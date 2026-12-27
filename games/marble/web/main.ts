import { MarbleEngine } from './engine.ts';
import { tournamentMission } from './finals.ts';
import { briefing, deliveryPrompt, progressLine, updateClock } from '../../../shared/sprint.ts';
import { beginRace, deliver, submitScore } from '../../../shared/round.ts';
import { running, stages } from '../../../shared/cup.ts';
import { grade } from '../../../shared/score.ts';
import './marble.css';
import { hints } from './hints.ts';
import { marbleLevels } from './levels.ts';
import { atlas } from './atlas.ts';
import { Flight, points, type Mission, type Point } from './mission.ts';
import { scoreStars } from './rules.ts';
import { mount, $, button, input, groups } from './view.ts';
import { editor } from './editor.ts';
import { makeBoard } from './board.ts';
import {
  readStandings,
  restore,
  save,
  tournament,
  total,
  rank,
  saveBest,
  download,
  type Round,
} from './competition.ts';
import { readSharedSession, recordSharedAttempt, persistSharedSession } from '../../../shared/session.ts';
declare const __MARBLE_ENGINE_PATH__: string;
const moduleUrl = new URL(__MARBLE_ENGINE_PATH__ + '/marble.js', document.baseURI).href;
const session = readSharedSession();
const gameId = 'marble-star-challenge';
const tutorial: Mission[] = marbleLevels.map((m) => ({ ...m, par: 1, zones: [], group: -1 }));
const book = restore();
const team = session?.teamName ?? 'Squadra';
const records = (book.records[session?.sessionId ?? 'local'] ??= {});
const owner = session?.sessionId ?? 'local';
const requested = new URL(location.href).searchParams.get('mode');
const tutorialDone = session?.games[gameId].status === 'completed';
const cup = session!.cup!;
const heat = cup.rounds[gameId];
let round: Round | undefined;
if (heat?.end === null) {
  round = book.rounds.find((x) => x.owner === owner && x.start === heat.start && !x.end);
  if (!round) {
    round = tournament(team, cup.code, cup.minutes);
    round.owner = owner;
    round.start = heat.start;
    book.rounds.push(round);
  }
  round.stages = stages(cup.code, gameId, cup.minutes);
  const restored: Round['best'] = {};
  heat.best.forEach((v, i) => {
    const n = round!.stages[i]!;
    if (v !== null)
      restored[n] =
        round!.best[n]?.points === v
          ? round!.best[n]!
          : {
              points: v,
              stars: 0,
              bonus: 0,
              efficiency: 0,
              time: heat.start,
              mission: atlas[n]!.id,
              curves: [],
            };
  });
  round.best = restored;
}
type Mode = 'classic' | 'explore' | 'tournament';
let mode: Mode = round ? 'tournament' : tutorialDone || requested === 'explore' ? 'explore' : 'classic',
  index =
    round?.index ??
    (mode === 'classic'
      ? Math.max(0, session?.games[gameId].levelScores.findIndex((v) => v === null) ?? 0)
      : 0);
let flight: Flight | undefined,
  trail: Point[][] = [],
  started = 0,
  attemptId = '',
  active = false,
  paused = false,
  loading = false;
let last = 0,
  acc = 0,
  raf = 0,
  generation = 0;
const stage = () => (mode === 'tournament' ? round!.stages[index]! : index);
const finals = atlas.map(tournamentMission);
const level = () => mode === 'classic' ? tutorial[index]! : (mode === 'tournament' ? finals : atlas)[stage()]!;
const count = () => (mode === 'explore' ? atlas.length : mode === 'tournament' ? round!.stages.length : tutorial.length);
const closed = () => mode === 'tournament' && !!round?.end;
const deadline = (r: Round) => r.start + r.minutes * 60000;
const expired = () => !!round && !round.end && Date.now() >= deadline(round);
mount();
const modal = $<HTMLDialogElement>('panel');
const board = makeBoard(draw);
let recordedCost = 0;
const edit = editor(level, draw);
function message(text: string) {
  $('marble-status').textContent = text;
}
function store() {
  if (!save(book)) $('progress').textContent = 'Salvataggio locale non disponibile. Esporta i risultati.';
}
function draw() {
  const m = level();
  board(m, edit.curves, active ? undefined : edit.preview, flight, trail);
  const hit = flight?.hit ?? m.stars.map(() => false);
  const n = hit.filter(Boolean).length;
  const classic = mode === 'classic';
  const score = classic ? scoreStars(n, hit.length) : points(hit, recordedCost, m.par).total;
  $('score-line').textContent =
    'Stelle ' +
    (classic ? n : hit.slice(0, -1).filter(Boolean).length) +
    ' / ' +
    (classic ? hit.length : hit.length - 1) +
    ' · Punteggio ' +
    score +
    '/100';
}
function labels() {
  const m = level();
  $('team-label').textContent = 'Squadra · ' + (mode === 'tournament' ? round!.name : team);
  $('level-title').textContent = m.title;
  $('group').textContent =
    mode === 'classic'
      ? 'Tutorial  /  ' + ['Retta', 'Parabola', 'Tratti'][index]
      : (mode === 'tournament'
          ? 'Gara ' + round!.code + '  /  '
          : 'Sfida ' + String(stage() + 1).padStart(2, '0') + '  /  ') + groups[m.group];
  $('level-label').textContent = index + 1 + ' / ' + count();
  $('level-subtitle').textContent =
    m.subtitle +
    (m.ordered ? ' Segui i numeri.' : '') +
    (m.portal ? ' Da A a B con la stessa velocità.' : m.spring ? ' La molla verde ti spinge in alto.' : '');
  $('legend').textContent =
    mode === 'classic'
      ? '★ Stella   ·   Rosso = parete   ·   Tratteggio = anteprima'
      : '◆ Bonus   ·   ⊗ Pericolo   ·   ' +
        m.par +
        (m.par === 1 ? ' curva ideale' : ' curve ideali') +
        (m.second ? '   ·   Segui il tuo colore' : '');
  $('tip').textContent = mode === 'classic' ? m.curiosity : hints[stage()]!;
  $('progress').textContent =
    mode === 'classic'
      ? 'Tutorial · ' + session!.games[gameId].levelScores.filter(v => v !== null).length + '/3 completate'
      : mode === 'explore'
        ? 'Record ' +
          (records[index]?.points ?? '—') +
          '/100 · ' +
          Object.keys(records).length +
          '/30 provate'
        : progressLine(cup.rounds[gameId]!.best, index);
  for (const id of ['classic', 'tournament', 'explore']) {
    button(id).classList.toggle('active', mode === id);
    button(id).disabled =
      (mode === 'tournament' && !closed() && id !== 'tournament') ||
      (id === 'tournament' && !!cup.rounds[gameId]?.end);
  }
  button('results').hidden = mode === 'classic';
  const tutorialOver = mode === 'classic' && session?.games[gameId].status === 'completed';
  button('prev-level').disabled = index === 0 || tutorialOver;
  button('next-level').disabled = index === count() - 1 || tutorialOver;
  button('pause').disabled = !active || mode === 'tournament';
  button('pause').textContent = paused ? 'Riprendi' : 'Pausa';
  button('complete-level').hidden = !active;

  button('launch').disabled = active || loading || closed() || tutorialOver;
  button('retry').textContent = tutorialOver ? 'Esplora 30 sfide' : 'Riprova';
  button('restart').disabled = closed() || tutorialOver;
  button('retry').disabled = closed();
  button('hint').disabled = mode === 'tournament';
  button('continue').hidden = index === count() - 1 && !tutorialOver && mode !== 'tournament';
  button('continue').textContent = tutorialOver
    ? session?.state === 'completed'
      ? 'Vedi risultato →'
      : 'Torna ai giochi →'
    : mode === 'tournament' && index === count() - 1 ? 'Riepilogo gara →' : 'Continua →';
  button('results').textContent =
    mode === 'tournament' ? 'Classifica · Concludi gara' : 'Risultati di esplorazione';
}
function endFlight() {
  generation++;
  cancelAnimationFrame(raf);
  if (flight) {
    trail = flight.trails;
    flight.dispose();
  }
  flight = undefined;
  loading = active = paused = false;
  last = acc = 0;
}
function recordClassic(reason: string, abandoned = false) {
  if (!session || !flight) return;
  const m = level(),
    got = flight.hit.filter(Boolean).length;
  const invalid = reason === 'numeric-error';
  const ok = recordSharedAttempt(session, gameId, index, {
    attemptId,
    levelId: m.id,
    levelVersion: m.version,
    maximum: 100,
    score: invalid || abandoned ? 0 : scoreStars(got, m.stars.length),
    startedAt: new Date(started).toISOString(),
    concludedAt: new Date().toISOString(),
    state: invalid ? 'numeric-error' : abandoned ? 'abandoned' : 'concluded',
    details: {
      conclusionReason: reason,
      collectedStars: got,
      maximumStars: m.stars.length,
      simulatedSeconds: flight.ticks / 240,
      realSeconds: (Date.now() - started) / 1000,
      curves: edit.drafts,
    },
  });
  if (ok) void persistSharedSession(session);
}
function cancel(reason: string) {
  if (active && mode === 'classic') recordClassic(reason, true);
  endFlight();
}
const projects = new Map<number, ReturnType<typeof edit.snapshot>>();
let initialized = false;
function navigate(next: Mode, i: number) {
  if (mode === 'tournament' && expired() && next !== 'tournament') {
    endRound();
    return;
  }

  if (active && !confirm('Abbandonare il lancio in corso?')) return;
  if (initialized && mode === 'tournament') projects.set(index, edit.snapshot());
  cancel('navigation');
  trail = [];
  mode = next;
  index = i;
  if (mode === 'tournament') {
    round!.index = i;
    store();
  }
  modal.close();
  $('tip').hidden = $('marble-math').hidden = true;
  edit.lock(closed());
  edit.reset(index, mode === 'classic');
  initialized = true;
  const saved = mode === 'tournament' ? projects.get(index) : undefined;
  if (saved) edit.resume(saved);
  labels();
  draw();
  clock();
  message(
    closed()
      ? 'Gara conclusa. Apri la classifica per esportare i risultati.'
      : edit.curves.length ? 'Pista recuperata. Puoi rilanciare.' : 'Aggiungi almeno una curva, poi lancia.',
  );
}
function retry() {
  if (active && !confirm('Interrompere il lancio?')) return;
  cancel('restart');
  edit.lock(false);
  $('marble-math').hidden = true;
  labels();
  draw();
  message('Modifica la pista oppure rilancia.');
}
function finish(reason: string) {
  if (!active || !flight) return;
  active = false;
  paused = false;
  cancelAnimationFrame(raf);
  const m = level(),
    got = flight.hit.filter(Boolean).length,
    all = got === flight.hit.length;
  const detail = points(flight.hit, edit.curves.length, m.par);
  const danger = flight.stopped.includes('Zona rossa');
  let feedback = all
    ? 'Hai raccolto tutte le stelle!'
    : danger
      ? 'Zona rossa! Guarda dove si interrompe la scia.'
      : 'Osserva la scia e correggi la pista.';
  if (mode === 'classic') {
    recordClassic(reason);
    if (session?.games[gameId].status === 'completed')
      feedback += ' Tutorial completato. Ora prova il torneo.';
  } else if (reason !== 'numeric-error') {
    saveBest(mode === 'explore' ? records : round!.best, stage(), {
      points: detail.total,
      mission: m.id,
      stars: detail.goal,
      bonus: detail.bonus,
      efficiency: detail.efficiency,
      time: Date.now(),
      curves: edit.drafts,
    });
    if (mode === 'tournament') submitScore(session!, gameId, index, detail.total);
    store();
  }
  flight.dispose();
  $('marble-math').hidden = false;
  $('math-title').textContent =
    mode === 'classic'
      ? ['Pendenza e direzione', 'Tangente e curvatura', 'Il moto a piccoli passi'][index]!
      : detail.total + ' / 100 punti';
  $('math-text').textContent =
    mode === 'classic'
      ? m.curiosity
      : 'Stelle ' +
        detail.goal +
        '/80 · Efficienza ' +
        detail.efficiency +
        '/15 · Bonus ' +
        detail.bonus +
        '/5. ' +
        m.curiosity;
  $('math-detail').textContent = m.detail;
  const done = mode === 'classic' && session?.games[gameId].status === 'completed';
  $('marble-game-finale').hidden = !done;
  if (done)
    $('marble-game-summary').textContent =
      team + ' · ' + grade(session!.games[gameId].total) + '. Tutorial concluso.';
  edit.lock(closed());
  labels();
  draw();
  message(feedback);
}
function frame(now: number) {
  if (!active || !flight || paused) return;
  if (expired()) {
    endRound();
    return;
  }
  acc += Math.min(0.08, (now - (last || now)) / 1000);
  last = now;
  try {
    while (acc >= 1 / 240 && flight.running) {
      flight.step();
      acc -= 1 / 240;
    }
    draw();
    if (!flight.running) {
      finish('end');
      return;
    }
    raf = requestAnimationFrame(frame);
  } catch (e) {
    finish('numeric-error');
    message((e as Error).message);
  }
}
button('launch').onclick = async () => {
  if (loading || active || closed()) return;
  if (!edit.curves.length) {
    message('Prima premi “Aggiungi curva”. Il tratteggio è solo un’anteprima.');
    return;
  }
  if (expired()) {
    endRound();
    return;
  }
  endFlight();
  const token = generation;
  loading = true;
  edit.lock(true);
  labels();
  $('marble-math').hidden = true;
  message('Preparazione del lancio…');
  try {
    const fresh = await Flight.create(level(), edit.curves, moduleUrl);
    if (token !== generation) {
      fresh.dispose();
      return;
    }
    flight = fresh;
    recordedCost = edit.curves.length;
    active = true;
    started = Date.now();
    attemptId = crypto.randomUUID();
    if (mode === 'tournament') {
      round!.tries++;
      store();
    }
    if (matchMedia('(max-width:740px)').matches) $('level-title').scrollIntoView({ block: 'start' });
    message('Pista bloccata durante il lancio.');
    raf = requestAnimationFrame(frame);
  } catch {
    message('Motore non disponibile. Riavvia con npm run dev:marble.');
  } finally {
    if (token === generation) {
      loading = false;
      edit.lock(active || closed());
      labels();
    }
  }
};
button('pause').onclick = () => {
  if (!active || mode === 'tournament') return;
  paused = !paused;
  last = 0;
  cancelAnimationFrame(raf);
  if (!paused) raf = requestAnimationFrame(frame);
  labels();
};
button('complete-level').onclick = () => (expired() ? endRound() : finish('manual'));
button('restart').onclick = retry;
button('retry').onclick = () => {
  if (mode === 'classic' && session?.games[gameId].status === 'completed') button('explore').click();
  else retry();
};
button('prev-level').onclick = () => navigate(mode, index - 1);
button('continue').onclick = () =>
  mode === 'classic' && session?.games[gameId].status === 'completed'
    ? button('back-menu').click()
    : mode === 'tournament' && index === count() - 1 ? standings(round!) : navigate(mode, index + 1);
button('next-level').onclick = () => navigate(mode, index + 1);
button('hint').onclick = () => {
  $('tip').hidden = !$('tip').hidden;
};
button('back-menu').onclick = () => {
  if (
    (active || (mode === 'tournament' && !closed())) &&
    !confirm('Tornare al menu? Il tempo della gara continua a scorrere.')
  )
    return;
  cancel('menu');
  location.href = new URL('./', document.baseURI).href;
};
button('classic').onclick = () => {
  if (session?.games[gameId].status === 'completed') {
    panel(
      'Tutorial completato',
      '<p>Il risultato è definitivo. Puoi provare le altre 30 piste oppure avviare un torneo.</p><button id="more">Esplora le sfide</button>',
    );
    button('more').onclick = () => button('explore').click();
  } else navigate('classic', 0);
};
function panel(title: string, html: string) {
  $('panel-title').textContent = title;
  $('panel-body').innerHTML = html;
  if (!modal.open) modal.showModal();
}
button('close').onclick = () => modal.close();
button('help').onclick = () =>
  panel(
    'Come si gioca',
    `
<p><strong>1. Disegna.</strong> Scegli una funzione. Sposta i cursori oppure scrivi i valori. Leggi le coordinate sul piano e scegli gli estremi del tratto.</p>
<p><strong>2. Conferma.</strong> Premi “Aggiungi curva”. Il tratteggio grigio è una prova. Usa “Modifica” per cambiare una curva già applicata.</p>
<p><strong>3. Lancia.</strong> Segui la scia e riprova. Nel tutorial le barre rosse sono solide. Nelle sfide i dischi con la croce fermano la pallina.</p>
<p>Le stelle numerate vanno prese in ordine. Il diamante è un bonus. Ogni pallina segue la propria sequenza. La blu raccoglie le stelle oro, la rosa quelle rosa. Le palline condividono le piste e si attraversano.</p>
<p>Il portale viola A trasferisce in B. La molla verde imposta la velocità verticale a +5,5. Si attivano una sola volta. I dischi mobili ripartono dalla stessa posizione a ogni lancio.</p>
<p>Formula libera: scrivi <code>0.1*(x-5)^2+6</code>. Usa il punto decimale e il segno * per moltiplicare. Sono disponibili sin, cos, sqrt e abs.</p>
<p>Solo il torneo a tempo assegna punti alla squadra. Tutorial ed Esplora servono per allenarsi. Esporta i dati prima di cambiare dispositivo.</p>`,
  );
button('explore').onclick = () => {
  panel(
    'Scegli una sfida',
    '<p>30 piste in sei gruppi. Puoi provare qualsiasi livello e migliorare il tuo record.</p>',
  );
  groups.forEach((g, k) => {
    const title = document.createElement('h3');
    title.textContent = k + 1 + ' · ' + g;
    const tiles = document.createElement('div');
    tiles.className = 'tiles';
    atlas.slice(5 * k, 5 * k + 5).forEach((m, j) => {
      const n = k * 5 + j,
        b = document.createElement('button');
      b.dataset.level = String(n);
      b.classList.toggle('done', !!records[n]);
      b.classList.toggle('current', mode === 'explore' && index === n);
      b.innerHTML =
        n +
        1 +
        '<small>' +
        m.title +
        '</small><small>' +
        (records[n] ? records[n]!.points + '/100' : '—') +
        '</small>';
      b.onclick = () => navigate('explore', n);
      tiles.append(b);
    });
    $('panel-body').append(title, tiles);
  });
};
const scoring =
  '80 punti per le stelle in proporzione, 5 per il diamante, 15 se prendi tutte le stelle entro il numero ideale di curve. Ogni curva extra costa 5 punti di efficienza.';
function standings(r: Round) {
  const rows = rank(book.rounds.filter((x) => x.minutes === r.minutes && x.code === r.code));
  panel(
    'Gara · ' + r.code,
    `<p id="standing"></p><div id="jump" class="race-jump"></div><p>${scoring}</p><div id="ranking"></div>
 <p>Classifica locale · ${r.minutes} minuti. A parità di punti precede chi consegna prima a partire dal proprio avvio. Il cronometro continua anche in questa finestra.</p>
 <button id="submit-round" class="primary">${r.end ? 'Torna alla squadra' : 'Concludi e registra'}</button>
 <button id="export">Esporta gara e classifica · JSON</button>
 <label>Unisci risultati di altre postazioni<input id="import" type="file" accept=".json,application/json" multiple></label>
 <p id="import-note" role="status">Usa solo file del tuo evento. Le classifiche locali non sono certificate.</p>`,
  );
  if (r === round && !r.end) {
    r.stages.forEach((stageId, i) => {
      const jump = document.createElement('button');
      jump.textContent = 'P' + (i + 1) + ' · ' + (r.best[stageId]?.points ?? '—');
      jump.title = atlas[stageId]!.title;
      jump.onclick = () => navigate('tournament', i);
      $('jump').append(jump);
    });
    const timer = document.createElement('strong');
    timer.id = 'race-clock';
    timer.textContent = $('timer').textContent;
    $('jump').append(timer);
  }
  $('standing').textContent =
    r.name +
    ' · ' +
    r.stages.map((n, i) => 'Prova ' + (i + 1) + ' → ' + (r.best[n]?.points ?? '—')).join('  ·  ') +
    ' · Totale ' +
    total(r.best) +
    '/500';
  rows.forEach((entry, k) => {
    const div = document.createElement('div');
    div.className = 'rank';
    div.textContent =
      k +
      1 +
      '. ' +
      entry.name +
      ' · ' +
      total(entry.best) +
      '/500 · ' +
      Math.ceil((entry.end! - entry.start) / 1000) +
      ' s';
    $('ranking').append(div);
  });
  button('submit-round').onclick = () => {
    if (r.end) location.assign(new URL('./', document.baseURI));
    else if (confirm(deliveryPrompt(cup.rounds[gameId]!.best))) endRound();
  };
  input('import').onchange = async () => {
    try {
      const files = Array.from(input('import').files ?? []);
      const rows: Round[] = [];
      for (const f of files) {
        if (f.size > 2000000) throw Error('File troppo grande.');
        rows.push(
          ...readStandings(
            await f.text(),
            r.code,
            r.minutes,
            atlas.map((m) => m.id),
          ),
        );
      }
      const ids = new Set(book.rounds.map((x) => x.id));
      let added = 0;
      for (const item of rows)
        if (!ids.has(item.id)) {
          ids.add(item.id);
          book.rounds.push(item);
          added++;
        }
      const saved = save(book);
      standings(r);
      $('import-note').textContent =
        'Risultati aggiunti: ' + added + (saved ? '' : ' · Memoria piena, esporta subito.');
    } catch (e) {
      $('import-note').textContent = (e as Error).message;
    }
  };
  button('export').onclick = () =>
    download({
      version: 2,
      round: r,
      score: total(r.best),
      standings: rows.map((x) => ({ ...x, score: total(x.best) })),
    });
}
function setup() {
  if (cup.rounds[gameId] || running(cup)) return;
  panel(
    'Torneo a squadre',
    `<p>${briefing(cup.minutes)}</p><p>Una stella in più per pista. Raccogli le stelle in ordine e punta al diamante finale.</p>
 <label>Nome squadra<input id="team" maxlength="24"></label>
 <label>Codice gara<input id="code" maxlength="16"></label>
 <label>Tempo totale in minuti<select id="duration"><option>${cup.minutes}</option></select></label>
 <p>${scoring}</p><p>Il tempo parte alla conferma e continua anche se chiudi la pagina. Il risultato viene registrato alla consegna o allo scadere del tempo.</p>
 <button id="begin" class="primary">Avvia il cronometro →</button><p id="notice"></p>`,
  );
  const previous = book.rounds.at(-1);
  if (previous) {
    const old = document.createElement('button');
    old.textContent = 'Ultima classifica · ' + previous.code;
    old.onclick = () => standings(previous);
    $('panel-body').append(old);
  }
  input('team').value = team;
  input('code').value = cup.code;
  input('duration').value = String(cup.minutes);
  for (const key of ['team', 'code', 'duration']) input(key).disabled = true;
  const begin = button('begin');
  begin.disabled = true;
  begin.textContent = 'Preparazione del motore…';
  MarbleEngine.prepare(moduleUrl).then(() => {
    begin.disabled = false;
    begin.textContent = 'Avvia il cronometro →';
  }).catch(() => {
    begin.textContent = 'Motore non disponibile. Riapri la gara per riprovare.';
  });
  begin.onclick = () => {
    const name = input('team').value.trim(),
      code = input('code').value.trim().toUpperCase();
    if (!name || !/^[A-Z0-9-]{1,16}$/.test(code)) {
      $('notice').textContent = 'Inserisci un nome e un codice con lettere A–Z, cifre o trattini.';
      return;
    }
    if (active && !confirm('Interrompere il lancio e iniziare la gara?')) return;
    cancel('tournament');
    const opening = beginRace(session!, gameId);
    if (!opening) return;
    round = tournament(team, cup.code, cup.minutes);
    round.start = opening.start;
    round.owner = owner;
    book.rounds.push(round);
    store();
    navigate('tournament', 0);
  };
}
function endRound() {
  if (!round || round.end) return;
  if (active) cancel('deadline');
  round.end = Math.min(Date.now(), deadline(round));
  store();
  generation++;
  loading = false;
  edit.lock(true);
  labels();
  $('timer').textContent = 'Fine';
  deliver(session!, gameId);
  location.replace(new URL('./', document.baseURI));
}
function clock() {
  if (!round || mode !== 'tournament') {
    $('timer').textContent = '';
    return;
  }
  if (expired()) {
    endRound();
    return;
  }
  const t = Math.max(0, Math.ceil((deadline(round) - Date.now()) / 1000));
  if (round.end) $('timer').textContent = 'Fine';
  else updateClock($('timer'), t, cup.minutes);
}
button('tournament').onclick = () => {
  if (round && mode === 'tournament') standings(round);
  else setup();
};
button('results').onclick = () => {
  if (mode === 'tournament') {
    standings(round!);
    return;
  }
  panel(
    'Esplorazione · ' + total(records) + '/3000',
    '<p>' +
      scoring +
      '</p><p>I record sono salvati in questo browser per la sessione corrente.</p><button id="export">Esporta i record · JSON</button>',
  );
  button('export').onclick = () => download({ version: 2, team, records, total: total(records) });
};
setInterval(clock, 250);
window.addEventListener('pagehide', () => cancel('exit'));
window.addEventListener('online', () => {
  if (session?.saveState === 'pending') void persistSharedSession(session);
});
setInterval(() => {
  if (session?.saveState === 'pending') void persistSharedSession(session);
}, 5000);
navigate(mode, index);
if (requested === 'tournament' && !round) setup();
if (requested === 'explore' && !round) button('explore').click();
