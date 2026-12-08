import '../ui/styles.css';
import { StreamAudio } from '../audio/audio';
import { registerOffline } from '../platform/offline';
import rawLevel from '../../../../content/levels/01-first-stream.json';
import second from '../../../../content/levels/02-stone-switchback.json';
import third from '../../../../content/levels/03-sliding-screen.json';
import { dt, minimumShovelM, score, shovelRadiusM } from '../game/session';
import type { Level, Stroke } from '../game/session';
import { createRenderer } from '../rendering/renderer';
import { PhysicsClient } from '../simulation/client';
import type { Command, Snapshot } from '../simulation/protocol';

const levels = [rawLevel, second, third] as unknown as Level[];
let levelIndex = 0;
let level = levels[0]!;
const root = document.querySelector<HTMLElement>('#app')!;
root.innerHTML = `
  <main>
    <aside class="control-panel" aria-label="Comandi">
      <h1>Ruscello</h1>
      <p class="level-name" id="level-name"></p>
      <p id="status" role="status">Sto preparando il ruscello…</p>
      <p id="hint"></p>
      <div class="game-actions">
        <button id="open" disabled>Apri la diga</button>
        <button id="finish" disabled hidden>Termina gioco</button>
        <button id="restart" class="quiet" disabled>Ricomincia</button>
        <button id="next" hidden>Livello successivo</button>
      </div>
      <label class="shovel-control">Dimensione pala
        <input id="shovel-size" type="range" min="${minimumShovelM}" max="${shovelRadiusM}" step=".01" value="${shovelRadiusM}">
        <output id="shovel-value" for="shovel-size">32 cm</output>
      </label>
      <div class="score-card">
        <p id="objects">Oggetti 0 / 3</p>
        <label>Laghetto <progress id="pond" value="0" max="1"></progress></label>
        <p><span id="score-caption">Punteggio provvisorio</span> <strong id="score">0 / 100</strong></p>
        <p id="goal">Raggiungi la soglia del laghetto e raccogli i tre oggetti.</p>
      </div>
      <div class="audio-controls"><label>Volume <input id="volume" type="range" min="0" max="100" value="25"></label>
        <button id="mute" class="quiet" aria-pressed="false">Silenzia</button></div>
      <p id="offline-notice" role="status" hidden></p>
    </aside>
    <div class="scene">
      <canvas tabindex="0" aria-label="Terreno scavabile. Usa le frecce per muovere la pala e spazio per scavare."></canvas>
    </div>
    <section id="reveal" hidden aria-labelledby="reveal-title">
      <h2 id="reveal-title">La matematica della corrente</h2>
      <p>Equazioni di Eulero incomprimibili in due dimensioni, con gravità e senza viscosità.</p>
      <p>Ad ogni passo la gravità accelera l’acqua. Il calcolo della pressione corregge i flussi in entrata e in uscita dalle celle. I marcatori seguono la velocità corretta e segnano dove c’è acqua.</p>
      <p class="equation"><var>u</var> = <var>u</var>* − Δ<var>t</var> ∇<var>q</var> &nbsp;·&nbsp; ∇·<var>u</var> ≈ 0</p>
      <p><var>u</var>* è la velocità dopo la gravità. <var>q</var> è la pressione divisa per la densità.</p>
      <p id="measurements"></p>
      <p id="areas"></p>
      <p id="finish-summary"></p>
      <p id="screen-note" hidden>La lamina scorre lungo le facce orizzontali della griglia. Cambia dove vale il vincolo di impermeabilità, mentre il modello del fluido resta quello di Eulero 2D inviscido.</p>
    </section>
  </main>`;

const canvas = root.querySelector('canvas')!;
let scene = createRenderer(canvas, level);
const shovelSize = root.querySelector<HTMLInputElement>('#shovel-size')!;
const selectedRadius = () => Math.round(shovelSize.valueAsNumber * 100) / 100;
const shovelValue = root.querySelector<HTMLOutputElement>('#shovel-value')!;
const levelName = root.querySelector<HTMLElement>('#level-name')!;
const points = root.querySelector<HTMLElement>('#score')!;
const scoreCaption = root.querySelector<HTMLElement>('#score-caption')!;
const goal = root.querySelector<HTMLElement>('#goal')!;
const finish = root.querySelector<HTMLButtonElement>('#finish')!;
const next = root.querySelector<HTMLButtonElement>('#next')!;
const finishSummary = root.querySelector<HTMLElement>('#finish-summary')!;
const screenNote = root.querySelector<HTMLElement>('#screen-note')!;
const audio = new StreamAudio();
const volume = root.querySelector<HTMLInputElement>('#volume')!;
const mute = root.querySelector<HTMLButtonElement>('#mute')!;
function updateVolume() {
  const silent = mute.getAttribute('aria-pressed') === 'true';
  audio.setVolume(silent ? 0 : volume.valueAsNumber / 100);
}
volume.addEventListener('input', updateVolume);
mute.addEventListener('click', () => {
  const silent = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(silent));
  mute.textContent = silent ? 'Riattiva audio' : 'Silenzia';
  updateVolume();
});
const status = root.querySelector<HTMLElement>('#status')!;
const hint = root.querySelector<HTMLElement>('#hint')!;
const restart = root.querySelector<HTMLButtonElement>('#restart')!;
const open = root.querySelector<HTMLButtonElement>('#open')!;
const objects = root.querySelector<HTMLElement>('#objects')!;
const pond = root.querySelector<HTMLProgressElement>('#pond')!;
const reveal = root.querySelector<HTMLElement>('#reveal')!;
const offlineNotice = root.querySelector<HTMLElement>('#offline-notice')!;
function showOfflineNotice(message: string) {
  offlineNotice.textContent = message;
  offlineNotice.hidden = false;
}
const measurements = root.querySelector<HTMLElement>('#measurements')!;
const areas = root.querySelector<HTMLElement>('#areas')!;
const client = new PhysicsClient();
declare const __RUSCELLO_ENGINE_PATH__: string;
const moduleUrl = new URL(`${__RUSCELLO_ENGINE_PATH__}/ruscello.js`, document.baseURI).href;
let snapshot: Snapshot | undefined;
let cursor: [number, number] = [(level.dam[0] + level.dam[2]) / 2, level.diggable[3] - .5];
let pending: {path: Stroke; radius: number}[] = [];
let lastPoint: [number, number] | undefined;
let previous: Snapshot | undefined;
let arrived = 0;
let activePointer: number | undefined;
let inFlight = false;
let action: 'open' | 'reset' | 'finish' | undefined;
let failed = false;
let ready = false;
let start = 0;
let physics = 0, copies = 0, delivery = 0, rendered = 0, trips = 0, ticks = 0, frames = 0, bytes = 0;
const format = new Intl.NumberFormat('it', {maximumFractionDigits: 3});

function redraw() {
  const before = performance.now();
  scene(snapshot, cursor, previous, arrived, selectedRadius());
  rendered += performance.now() - before;
  frames++;
}

function syncControls() {
  open.disabled = failed || snapshot?.phase !== 'planning' || action !== undefined;
  restart.disabled = !ready || action === 'reset';
  finish.hidden = snapshot?.phase !== 'running' || failed;
  finish.disabled = finish.hidden || action !== undefined;
  shovelSize.disabled = snapshot?.phase !== 'planning' || failed;
  next.hidden = snapshot?.phase !== 'won' || levelIndex >= levels.length - 1 || action !== undefined;
  next.disabled = next.hidden;
}

async function request(command: Command) {
  inFlight = true;
  if (command.type === 'reset' || command.type === 'init') {
    if (command.type === 'reset' && command.level !== level) {
      level = command.level;
      scene = createRenderer(canvas, level);
    }
    levelName.textContent = `Livello ${levelIndex + 1} / ${levels.length} · ${level.presentation.title}`;
    pending = [];
    cursor = [(level.dam[0] + level.dam[2]) / 2, level.diggable[3] - .5];
    lastPoint = undefined;
    activePointer = undefined;
    reveal.hidden = true;
    physics = copies = delivery = rendered = trips = ticks = frames = bytes = 0;
  }
  try {
    const result = await client.request(command);
    previous = snapshot?.phase === 'running' && result.snapshot.phase === 'running' && snapshot.screenLeft === result.snapshot.screenLeft ? snapshot : undefined;
    snapshot = result.snapshot;
    arrived = performance.now();
    ready = true;
    failed = false;
    const { phase, collected, pond: area } = snapshot;
    if (command.type === 'init') {
      void registerOffline(showOfflineNotice).catch(() =>
        showOfflineNotice('Modalità offline non disponibile. La partita può continuare.'));
    }
    if (phase !== 'running') audio.stop();
    if (command.type === 'open') {
      audio.start();
      start = performance.now();
      rendered = frames = 0;
    }
    if (command.type === 'tick') {
      physics += snapshot.physicsMs;
      copies += snapshot.copyMs;
      trips += result.roundTripMs;
      delivery += result.deliveryMs;
      ticks++;
      bytes += snapshot.soil.byteLength + snapshot.markers.byteLength;
    }
    const count = collected.filter(Boolean).length;
    objects.textContent = `Oggetti ${count} / 3`;
    pond.value = Math.min(1, area / level.target.areaM2);
    const message = {
      planning: 'Prepara la strada per l’acqua.',
      running: 'L’acqua ha preso il via.',
      won: 'Il castoro ha il suo laghetto!',
      lost: 'Il laghetto o la raccolta sono incompleti.',
    }[phase];
    if (status.textContent !== message) status.textContent = message;
    const instruction = {
      planning: level.presentation.hint ?? 'Scava dalla diga, aggira la roccia e guida l’acqua al laghetto.',
      running: snapshot.peakPond >= level.target.areaM2 ? 'Soglia d’acqua raggiunta. Puoi continuare a osservare.' : 'Osserva il percorso dell’acqua e cerca di raccogliere tutti gli oggetti.',
      won: 'Hai raccolto la ghianda, la foglia e la pigna.',
      lost: 'Ricomincia e traccia un canale verso il laghetto, passando per i tre oggetti.',
    }[phase];
    if (hint.textContent !== instruction) hint.textContent = instruction;
    const resultScore = score(snapshot.peakPond, level.target.areaM2, collected);
    points.textContent = `${resultScore.total} / 100`;
    goal.textContent = `Soglia ${format.format(level.target.areaM2)} m² e tre oggetti. Conta il massimo trattenuto: fino a 70 punti. Oggetti: 10 ciascuno.`;
    const ended = phase === 'won' || phase === 'lost';
    reveal.hidden = !ended;
    scoreCaption.textContent = ended ? 'Punteggio finale' : 'Punteggio provvisorio';
    if (!previous || ended) redraw();
    if (ended) {
      finishSummary.textContent = `${snapshot.completion === 'manual' ? 'Conclusione manuale' : 'Quiete persistente'}. Punteggio ${resultScore.total}/100: acqua ${resultScore.water}/70 sul massimo trattenuto, oggetti ${resultScore.objects}/30. Velocità RMS finale ${format.format(snapshot.speedRms)} m/s, massima ${format.format(snapshot.speedMax)} m/s.`;
      screenNote.hidden = !level.screen;
      const pressure = Number.isFinite(snapshot.divergence)
        ? `Divergenza massima all’ultimo passo: ${snapshot.divergence.toExponential(2)} s⁻¹.`
        : 'Il tentativo si è concluso prima del primo calcolo di pressione.';
      measurements.textContent = `In ${format.format(snapshot.time)} s il laghetto ha raggiunto ${format.format(snapshot.peakPond)} m² d’acqua. ${pressure}`;
      areas.textContent = `I marcatori rappresentano ${format.format(snapshot.markerArea)} m² d’acqua. Le celle che li contengono coprono ${format.format(snapshot.occupiedArea)} m². Più marcatori possono trovarsi nella stessa cella.`;
      console.info('Ruscello timings (ms)', JSON.stringify({ physics, copies, delivery, rendering: rendered, roundTrips: trips, ticks, frames, bytes }));
    }
  } catch (error) {
    failed = true;
    audio.stop();
    status.textContent = error instanceof Error ? error.message : 'Impossibile continuare la partita.';
    hint.textContent = '';
  } finally {
    inFlight = false;
    if (command.type === action || failed) action = undefined;
    syncControls();
  }
}

function queuePoint(point: [number, number]) {
  pending.push({path: [lastPoint ?? point, point], radius: selectedRadius()});
  lastPoint = cursor = point;
}

function pointer(event: PointerEvent): [number, number] {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * level.domain.nx / rect.width;
  const y = (rect.bottom - event.clientY) * level.domain.ny / rect.height;
  return [Math.max(0, Math.min(level.domain.nx, x)), Math.max(0, Math.min(level.domain.ny, y))];
}

canvas.addEventListener('pointerdown', event => {
  if (snapshot?.phase !== 'planning' || failed || action !== undefined) return;
  if (activePointer !== undefined || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  activePointer = event.pointerId;
  lastPoint = undefined;
  queuePoint(pointer(event));
});
canvas.addEventListener('pointermove', event => {
  if (snapshot?.phase !== 'planning' || failed || action !== undefined) return;
  const point = pointer(event);
  if (activePointer === event.pointerId) {
    for (const sample of event.getCoalescedEvents?.() ?? []) queuePoint(pointer(sample));
    queuePoint(point);
  } else {
    cursor = point;
    redraw();
  }
});
canvas.addEventListener('pointerup', event => {
  if (activePointer !== event.pointerId) return;
  if (snapshot?.phase === 'planning' && !failed && action === undefined) queuePoint(pointer(event));
  activePointer = undefined;
});
canvas.addEventListener('lostpointercapture', event => {
  if (activePointer === event.pointerId) activePointer = undefined;
});
canvas.addEventListener('keydown', event => {
  if (snapshot?.phase !== 'planning' || failed || action !== undefined) return;
  const moves: Record<string, [number, number]> = {ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    ArrowUp: [0, 1], ArrowDown: [0, -1]};
  const move = moves[event.key];
  if (move) {
    event.preventDefault();
    cursor = [Math.max(0, Math.min(level.domain.nx - 1, cursor[0] + move[0])),
      Math.max(0, Math.min(level.domain.ny - 1, cursor[1] + move[1]))];
    redraw();
  }
  if (event.code === 'Space') {
    event.preventDefault();
    lastPoint = undefined;
    queuePoint(cursor);
  }
});

open.addEventListener('click', () => {
  void audio.unlock().catch(() => undefined);
  action = 'open';
  syncControls();
});
restart.addEventListener('click', () => { action = 'reset'; syncControls(); });
finish.addEventListener('click', () => { action = 'finish'; syncControls(); });
next.addEventListener('click', () => { levelIndex++; action = 'reset'; syncControls(); });
shovelSize.addEventListener('input', () => {
  shovelValue.value = `${Math.round(shovelSize.valueAsNumber * 100)} cm`;
  redraw();
});
window.addEventListener('pagehide', event => { if (!event.persisted) client.dispose(); });

function frame(now: number) {
  if (!inFlight && action === 'reset') void request({type: 'reset', level: levels[levelIndex]!});
  else if (!inFlight && !failed && snapshot) {
    if (snapshot.phase === 'planning' && pending.length)
      void request({type: 'dig', strokes: pending.splice(0)});
    else if (action === 'finish') void request({type: 'finish'});
    else if (action === 'open') void request({type: 'open'});
    else if (snapshot.phase === 'running') {
      const due = Math.floor((((now - start) / 1000) - snapshot.time) / dt + 1e-8);
      if (due > 0) void request({type: 'tick', steps: Math.min(due, 6)});
    }
  }
  if (previous && snapshot?.phase === 'running' && now - arrived <= 45) redraw();
  requestAnimationFrame(frame);
}

levelName.textContent = `Livello 1 / ${levels.length} · ${level.presentation.title}`;
syncControls();
scene();
if (import.meta.env.VITE_RUSCELLO_UI_ONLY === '1') {
  status.textContent = 'Anteprima dell’interfaccia. Avvia il gioco con npm run dev:game.';
  hint.textContent = '';
} else {
  void request({type: 'init', moduleUrl, level});
}
requestAnimationFrame(frame);
