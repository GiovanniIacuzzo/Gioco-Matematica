import './ui/styles.css';
import { StreamAudio } from './audio/audio';
import { Campaign, levels } from './game/campaign';
import { Player } from './game/player';
import { dt, score } from './game/session';
import { ExcavationQueue, shovelControls } from './input/commands';
import { browserStorage, loadPreferences, savePreferences } from './persistence/preferences';
import { ResultArchive, scoringRules } from './persistence/results';
import type { Result } from './persistence/results';
import { addAttempt, checkpointSession, newTeamSession } from './game/team-session';
import type { TeamSession } from './game/team-session';
import { TeamStore } from './persistence/team-store';
import { registerOffline } from '../../../shared/offline';
import { createRenderer } from './rendering/renderer';
import { PhysicsClient } from './simulation/client';
import type { Command, Snapshot } from './simulation/protocol';
import { createView } from './ui/view';
import {readSharedSession,recordSharedAttempt,saveSharedSession,persistSharedSession} from '../../../shared/session';

const uiOnly = import.meta.env.VITE_RUSCELLO_UI_ONLY === '1';
const storage = browserStorage();
const preferences = loadPreferences(storage);
const player = new Player(preferences, storage);
const archive = new ResultArchive(storage);
const teamStore = new TeamStore(storage);
const campaign = new Campaign();
let sharedSession=readSharedSession();
// Collection sessions are authoritative for new play. Keep the legacy store
// readable for old standalone data, but do not mirror a current Ruscello play
// into a second session/result file.
let teamSession: TeamSession | undefined = sharedSession ? undefined : teamStore.loadActive();
if(sharedSession&&teamSession&&teamSession.teamName!==sharedSession.teamName){teamStore.clearActive();teamSession=undefined;}
const view = createView(document.querySelector<HTMLElement>('#app')!, preferences);
const menuButton=document.createElement('button');menuButton.id='return-to-menu';menuButton.className='quiet';menuButton.textContent='Torna ai giochi';menuButton.setAttribute('aria-label','Torna al menu dei giochi');view.get('player-name').after(menuButton);
const audio = new StreamAudio();
const queue = new ExcavationQueue();
const client = new PhysicsClient();
declare const __RUSCELLO_ENGINE_PATH__: string;
const moduleUrl = new URL(`${__RUSCELLO_ENGINE_PATH__}/ruscello.js`, document.baseURI).href;
let scene = createRenderer(view.canvas,campaign.level);
let session = 0;
let initialized = false;
let snapshot: Snapshot | undefined;
let previous: Snapshot | undefined;
let identity: ReturnType<Player['newIdentity']> | undefined;
let inFlight = false, failed = false, recorded = false;
let action: 'open' | 'finish' | 'reset' | 'settle' | undefined;
let arrived = 0, start = 0;
let attemptStartedAt = new Date().toISOString(), initialWaterArea = 0;
let digLog: {step:number;cells:number[]}[] = [];
let loggedDigCells = 0;
const maxLoggedDigCells = 32_000;
const blankMetrics = () => ({physics:0,copies:0,delivery:0,rendering:0,roundTrips:0,ticks:0,frames:0,bytes:0,edits:0,dragTicks:0});
let metrics = blankMetrics();

function paint() {
  const before = performance.now();
  scene(snapshot, shovel.cursor(), previous, arrived, preferences.radius);
  metrics.rendering += performance.now() - before;
  metrics.frames++;
}

function editable() {
  return !failed && !action && !view.dialog.open &&
    (snapshot?.phase === 'planning' || snapshot?.phase === 'running');
}

const shovel = shovelControls(view.canvas, queue, () => campaign.level, () => preferences.radius, editable, paint);

function sound(update: () => void) {
  try { update(); } catch { /* Audio availability never gates the simulation. */ }
}

function syncControls() {
  const ready = !!snapshot && !view.dialog.open && action !== 'reset';
  const finalized=teamSession?.state==='completed';
  view.open.disabled = finalized || !ready || !editable() || snapshot?.phase !== 'planning';
  view.finish.hidden = snapshot?.phase !== 'running' || failed;
  view.finish.disabled = view.finish.hidden || !!action;
  view.shovel.disabled = finalized || !editable();
  view.restart.disabled = finalized || !ready;
  view.previous.disabled = finalized || !ready || !campaign.hasPrevious;
  view.next.hidden = !ready || !['won','lost'].includes(snapshot?.phase ?? '') || !campaign.hasNext;
  if(teamSession?.state==='completed') view.next.hidden=true;
  view.next.disabled = view.next.hidden;
  view.button('change-player').disabled = uiOnly || !!action || view.dialog.open;
}

function record(outcome: Result['outcome'], reason: Result['reason']) {
  if (!identity || !snapshot || recorded) return;
  recorded = true;
  const {collected, peakPond} = snapshot;
  const level = campaign.level;
  const result = score(peakPond,level.target.areaM2,collected);
  if(sharedSession&&sharedSession.state==='active'){
    recordSharedAttempt(sharedSession,'ruscello',campaign.index,{attemptId:identity.id,levelId:level.id,levelVersion:level.levelVersion,
      score:outcome==='error'||outcome==='abandoned'?0:result.total,maximum:100,state:outcome==='error'?'numeric-error':outcome==='abandoned'?'abandoned':'concluded',
      startedAt:attemptStartedAt,concludedAt:new Date().toISOString(),details:{outcome,reason,collected,initialAreaM2:initialWaterArea,peakPondM2:peakPond,targetAreaM2:level.target.areaM2,simulatedSeconds:snapshot.time,realSeconds:start?Math.max(0,(performance.now()-start)/1000):0}});
    const saved=saveSharedSession(sharedSession);if(!saved)view.get('save-result').textContent='Sessione non salvata: lo spazio locale non è disponibile.';
    else void persistSharedSession(sharedSession);
    if(sharedSession.games.ruscello.status==='completed'){
      view.get('participation-finale').hidden=false;
      view.get('participation-summary').textContent=`${sharedSession.teamName} · livelli ${sharedSession.games.ruscello.levelScores.map(x=>`${x}/100`).join(' · ')} · totale ${sharedSession.games.ruscello.total}/300. Il completamento indica che avete concluso i tre livelli; non richiede il punteggio massimo.`;
    }
  }
  const saved = archive.save({
    version:1,...identity,level:level.id,rules:scoringRules,...result,
    collected:collected.filter(Boolean).length,outcome,reason,date:new Date().toISOString(),
  });
  view.get('save-result').textContent = saved ? 'Tentativo registrato sul dispositivo.' :
    'Salvataggio locale non disponibile. Il tentativo non è stato registrato.';
  view.standings(levels,archive);
  if(teamSession) {
    const state=outcome==='abandoned'?'abandoned':outcome==='error'?'numeric-error':'concluded';
    const endedAt=new Date().toISOString();
    const accepted=addAttempt(teamSession,{
      attemptId:identity.id,levelId:level.id,levelVersion:level.levelVersion,scoringVersion:scoringRules,
      state,outcome:state==='abandoned'?'abandoned':state==='numeric-error'?'numeric-error':outcome==='won'?'victory':'incomplete',
      score:state==='concluded'?result.total:0,waterPoints:state==='concluded'?result.water:0,
      objectPoints:state==='concluded'?result.objects:0,collected,initialAreaM2:initialWaterArea,
      peakPondM2:peakPond,targetAreaM2:level.target.areaM2,
      conclusionReason:state==='abandoned'?'abandoned':state==='numeric-error'?'numeric-error':reason==='quiet'?'quiet':'manual',
      startedAt:attemptStartedAt,concludedAt:endedAt,simulatedSeconds:snapshot.time,
      realSeconds:start?Math.max(0,(performance.now()-start)/1000):0,digLog:digLog.slice(-512),
      obstacleConfig:{trajectoryVersion:'prescribed-triangle-v1',seed:0,obstacles:level.movingObstacles.map(x=>({...x}))},
    });
    if(accepted) {
      teamSession.currentLevel=level.id;
      const local=teamStore.save(teamSession);
      view.teamSaveState('pending',local);
      void teamStore.sync(teamSession).then(ok=>{if(ok)view.teamSaveState('saved',true);});
      if(teamSession.state==='completed') view.teamFinished(teamSession);
    }
  }
}

async function request(command: Command) {
  const owner = session;
  const dragged = shovel.dragging();
  const editCount = 'cells' in command ? command.cells.length : 0;
  inFlight = true;
  const resetting = command.type === 'reset' || command.type === 'init';
  if (resetting) {
    const level = campaign.level;
    identity = player.newIdentity();
    recorded = false;
    previous = snapshot = undefined;
    scene = createRenderer(view.canvas,level);
    view.get('level-name').textContent = `Livello ${campaign.index+1} / ${levels.length} · ${level.presentation.title}`;
    view.get('player-name').textContent = identity.nickname;
    view.get('save-result').textContent = '';
    view.reveal.hidden = true;
    metrics = blankMetrics();
    attemptStartedAt=new Date().toISOString();
    initialWaterArea=0;
    digLog=[];
    loggedDigCells=0;
    if(teamSession?.state==='active') {checkpointSession(teamSession,level.id);teamStore.save(teamSession);}
  }
  try {
    const result = await client.request(command,owner);
    if (owner !== session) return;
    const last = snapshot;
    snapshot = result.snapshot;
    const phase = snapshot.phase;
    const currentSnapshot = snapshot;
    const sameBarriers = !!last && !!currentSnapshot &&
      last.movingObstacles.length === currentSnapshot.movingObstacles.length &&
      last.movingObstacles.every((position,index) => position === currentSnapshot.movingObstacles[index]);
    previous = last?.phase === 'running' && phase === 'running' && sameBarriers && currentSnapshot &&
      last.geometryRevision === currentSnapshot.geometryRevision ? last : undefined;
    arrived = performance.now();
    failed = false;
    if (command.type === 'init') {
      initialized = true;
      void registerOffline(message => {
        view.get('offline-notice').textContent = message;
        view.get('offline-notice').hidden = false;
      }).catch(() => undefined);
    }
    if(resetting) {
      initialWaterArea=snapshot.initialArea;
      if(teamSession?.state==='active'&&identity) {
        teamSession.activeAttempt={attemptId:identity.id,levelId:campaign.level.id,levelVersion:campaign.level.levelVersion,
          startedAt:attemptStartedAt,initialAreaM2:initialWaterArea};
        teamStore.save(teamSession);
        void teamStore.sync(teamSession).then(ok=>{if(ok)view.teamSaveState('saved',true);});
      }
    }
    if (command.type === 'open') {
      start = performance.now();
      sound(() => audio.start());
      metrics.rendering = metrics.frames = 0;
    }
    if ('cells' in command && command.cells.length) {
      const step=Math.round((last?.time ?? snapshot.time)/dt),tail=digLog.at(-1);
      const available=Math.max(0,maxLoggedDigCells-loggedDigCells);
      if(available) {
        const cells=[...new Set(command.cells)].sort((a,b)=>a-b).slice(0,available);
        if(tail?.step===step) {
          const merged=[...new Set([...tail.cells,...cells])].sort((a,b)=>a-b);
          loggedDigCells+=merged.length-tail.cells.length;tail.cells=merged;
        } else if(digLog.length<512) {digLog.push({step,cells});loggedDigCells+=cells.length;}
      }
    }
    sound(() => {
      if (snapshot!.collected.some((got,i) => got && !last?.collected[i])) audio.cue([660,880]);
      if (phase === 'running') audio.motion(snapshot!.speedRms);
      else audio.stop();
    });
    if (command.type === 'tick') {
      metrics.physics += snapshot.physicsMs;
      metrics.copies += snapshot.copyMs;
      metrics.roundTrips += result.roundTripMs;
      metrics.delivery += result.deliveryMs;
      metrics.edits += editCount;
      if (dragged) metrics.dragTicks++;
      metrics.ticks++;
      metrics.bytes += snapshot.soil.byteLength + snapshot.markers.byteLength + snapshot.movingObstacles.byteLength;
    }
    view.synopsis(snapshot,campaign.level);
    if (!previous) paint();
    if (phase === 'won' || phase === 'lost') {
      sound(() => audio.cue(phase === 'won' ? [523,659,784] : [392,330]));
      record(phase,snapshot.completion ?? 'manual');
      console.info('Ruscello timings (ms)', JSON.stringify(metrics));
    }
  } catch (error) {
    if (owner !== session) return;
    failed = true;
    sound(() => audio.stop());
    if (snapshot?.phase === 'running') record('error','engine');
    view.get('status').textContent = error instanceof Error ? error.message : 'Impossibile continuare la partita.';
    view.get('hint').textContent = '';
  } finally {
    inFlight = false;
    if (owner === session && (command.type === action || failed || command.type === 'init')) action = undefined;
    syncControls();
  }
}

function abandon(reason: 'navigation' | 'reset' | 'player') {
  if (action || view.dialog.open) return false;
  if ((snapshot?.phase === 'running' || snapshot?.phase === 'planning') && !failed) {
    if (!window.confirm('Abbandonare il tentativo in corso?')) return false;
    record('abandoned',reason);
  }
  session++;
  failed = false;
  sound(() => audio.stop());
  previous = snapshot = undefined;
  view.reveal.hidden = true;
  shovel.reset();
  paint();
  return true;
}

function navigate(delta?: -1 | 1) {
  if (!abandon(delta ? 'navigation' : 'reset')) return;
  if (delta) campaign.move(delta);
  if(teamSession) {
    if(checkpointSession(teamSession,campaign.level.id)) {
      teamStore.save(teamSession);
      void teamStore.sync(teamSession).then(ok=>{if(ok)view.teamSaveState('saved',true);});
    }
  }
  action = 'reset';
  syncControls();
}

function askPlayer() {
  view.nickname.value = player.nickname ?? '';
  view.remember.checked = !!preferences.nickname || !player.nickname;
  view.get('player-error').textContent = '';
  view.dialog.showModal();
  syncControls();
}

view.dialog.addEventListener('cancel', event => event.preventDefault());
view.form.addEventListener('submit', event => {
  event.preventDefault();
  const result = player.choose(view.nickname.value,view.remember.checked);
  if (!result.ok) {
    view.get('player-error').textContent = 'Inserisci un nickname da 1 a 24 caratteri.';
    return;
  }
  view.dialog.close();
  teamSession=newTeamSession(player.nickname!,levels.map(level=>({id:level.id,version:level.levelVersion})));
  teamStore.save(teamSession);
  view.get('player-name').textContent = player.nickname!;
  action = 'reset';
  syncControls();
  if (!result.persisted && view.remember.checked)
    view.get('save-result').textContent = 'Il nickname vale per questa sessione.';
});
view.button('change-player').addEventListener('click', () => { if (abandon('player')) location.href=new URL('./',document.baseURI).href; });
menuButton.addEventListener('click',()=>{if(!abandon('navigation'))return;location.href=new URL('./',document.baseURI).href;});
view.button('return-to-games').addEventListener('click',()=>{if(abandon('navigation'))location.href=new URL('./',document.baseURI).href;});
view.button('new-team').addEventListener('click',()=>{
  if(teamSession?.state==='completed') {teamStore.clearActive();teamSession=undefined;campaign.select(levels[0]!.id);view.get('team-finale').hidden=true;askPlayer();}
});
view.button('clear-results').addEventListener('click', () => {
  if (!window.confirm('Cancellare tutti i risultati su questo dispositivo?')) return;
  view.get('save-result').textContent = archive.clear() ? 'Risultati locali cancellati.' : 'Cancellazione non riuscita.';
  view.standings(levels,archive);
});
view.open.addEventListener('click', () => {
  if(sharedSession?.state==='active'){sharedSession.games.ruscello.status='in-progress';sharedSession.revision++;sharedSession.saveState='pending';saveSharedSession(sharedSession);void persistSharedSession(sharedSession);}
  void audio.unlock().catch(() => undefined);
  action = 'open';
  syncControls();
});
view.restart.addEventListener('click', () => navigate());
view.previous.addEventListener('click', () => navigate(-1));
view.next.addEventListener('click', () => navigate(1));
view.finish.addEventListener('click', () => { action = 'finish'; syncControls(); });

function saveControls() {
  view.updatePreferenceView();
  sound(() => audio.setVolume(preferences.muted ? 0 : preferences.volume));
  savePreferences(storage,preferences);
}
view.shovel.addEventListener('input', () => { preferences.radius = Math.round(view.shovel.valueAsNumber*100)/100; saveControls(); paint(); });
view.volume.addEventListener('input', () => { preferences.volume = view.volume.valueAsNumber/100; saveControls(); });
view.mute.addEventListener('click', () => { preferences.muted = !preferences.muted; saveControls(); });
sound(() => audio.setVolume(preferences.muted ? 0 : preferences.volume));

window.addEventListener('pagehide', event => {
  if (event.persisted) return;
  if (snapshot?.phase === 'running' && !failed) record('abandoned','page');
  sound(() => audio.dispose());
  client.dispose();
});

function frame(now: number) {
  if (!inFlight && action === 'reset' && !view.dialog.open) {
    void request(initialized ? {type:'reset',level:campaign.level} : {type:'init',moduleUrl,level:campaign.level});
  } else if (!inFlight && !failed && snapshot && !view.dialog.open) {
    if (action === 'finish') void request({type:'finish',cells:queue.take()});
    else if (snapshot.phase === 'planning') {
      if (queue.size) void request({type:'dig',cells:queue.take()});
      else if (action === 'open') void request({type:'open'});
    } else if (snapshot.phase === 'running') {
      const due = Math.floor(((now-start)/1000 - snapshot.time)/dt + 1e-8);
      if (queue.size || due > 0) {
        if (!queue.size && !shovel.dragging() && snapshot.quietReady) {
          action = 'settle';
          syncControls();
          void request({type:'settle'});
        } else void request({type:'tick',steps:Math.max(0,Math.min(due,6)),cells:queue.take()});
      }
    }
  }
  if (previous && snapshot?.phase === 'running' && now-arrived <= 45) paint();
  requestAnimationFrame(frame);
}

view.standings(levels,archive);
paint();
if (uiOnly)
  view.get('status').textContent = 'Anteprima dell’interfaccia. Avvia il gioco con npm run dev:game.';
else if (teamSession?.state==='completed') {
  player.nickname=teamSession.teamName;
  view.get('player-name').textContent=teamSession.teamName;
  view.teamFinished(teamSession,false);
  view.get('level-name').textContent='Ruscello · percorso completato';
} else if (teamSession?.state==='active') {
  player.nickname=teamSession.teamName;
  campaign.select(teamSession.currentLevel);
  view.get('player-name').textContent=teamSession.teamName;
  const interrupted=teamSession.activeAttempt;
  if(interrupted) {
    const level=levels.find(x=>x.id===interrupted.levelId)!;
    addAttempt(teamSession,{attemptId:interrupted.attemptId,levelId:level.id,levelVersion:interrupted.levelVersion,
      scoringVersion:scoringRules,state:'abandoned',outcome:'abandoned',score:0,waterPoints:0,objectPoints:0,collected:[false,false,false],
      initialAreaM2:interrupted.initialAreaM2,peakPondM2:0,targetAreaM2:level.target.areaM2,
      conclusionReason:'abandoned',startedAt:interrupted.startedAt,concludedAt:new Date().toISOString(),
      simulatedSeconds:0,realSeconds:0,digLog:[],obstacleConfig:{trajectoryVersion:'prescribed-triangle-v1',seed:0,
        obstacles:level.movingObstacles.map(x=>({...x}))}});
    teamStore.save(teamSession);
    void teamStore.sync(teamSession);
  }
  action='reset';
} else if(sharedSession?.state==='active') {
  player.nickname=sharedSession.teamName;
  action='reset';
} else if (player.nickname) {
  teamSession=newTeamSession(player.nickname,levels.map(level=>({id:level.id,version:level.levelVersion})));
  teamStore.save(teamSession);
  action = 'reset';
}
else askPlayer();
syncControls();
requestAnimationFrame(frame);

window.addEventListener('online',()=>{if(teamSession)void teamStore.retry(teamSession).then(ok=>{if(ok)view.teamSaveState('saved',true);});if(sharedSession?.saveState==='pending')void persistSharedSession(sharedSession);});
window.setInterval(()=>{if(sharedSession?.saveState==='pending')void persistSharedSession(sharedSession);},5000);
window.setInterval(()=>{if(teamSession?.state==='active'||teamSession?.state==='completed')void teamStore.retry(teamSession).then(ok=>{if(ok)view.teamSaveState('saved',true);});},5000);
