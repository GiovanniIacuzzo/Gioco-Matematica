import '../ui/styles.css';
import { StreamAudio } from '../audio/audio';
import { registerOffline } from '../platform/offline';
import rawLevel from '../../../../content/levels/01-first-stream.json';
import { dt, timeLimit } from '../game/session';
import type { Level, Stroke } from '../game/session';
import { createRenderer } from '../rendering/renderer';
import { PhysicsClient } from '../simulation/client';
import type { Command, Snapshot } from '../simulation/protocol';

const level = rawLevel as unknown as Level;
const root = document.querySelector<HTMLElement>('#app')!;
root.innerHTML = `
  <header><span class="brand">ruscello<span class="brand-dot">.</span></span><div class="header-actions"><label>Volume <input id="volume" type="range" min="0" max="100" value="25"></label><button id="mute" class="quiet" aria-pressed="false">Silenzia</button><button id="restart" class="quiet" disabled>Ricomincia</button></div></header>
  <main>
    <h1>${level.presentation.title}</h1>
    <div class="scene">
      <canvas tabindex="0" aria-label="Terreno scavabile. Usa le frecce per muovere il cursore e spazio per scavare."></canvas>
      <div class="hud"><span id="objects">Oggetti 0 / 3</span><label>Laghetto <progress id="pond" value="0" max="1"></progress></label></div>
    </div>
    <div class="controls"><div><p id="status" role="status">Sto preparando il ruscello…</p>
    <p id="hint">Scava dalla diga, aggira la roccia e guida l’acqua al laghetto.</p></div>
    <button id="open" disabled>Apri la diga <span aria-hidden="true">→</span></button></div>
    <p id="offline-notice" role="status" hidden></p>
    <section id="reveal" hidden aria-labelledby="reveal-title">
      <h2 id="reveal-title">La matematica della corrente</h2>
      <p>Ad ogni passo la gravità accelera l’acqua. Il calcolo della pressione corregge i flussi in entrata e in uscita dalle celle. I marcatori seguono la velocità corretta e segnano dove c’è acqua.</p>
      <p class="equation"><var>u</var> = <var>u</var>* − Δ<var>t</var> ∇<var>q</var> &nbsp;·&nbsp; ∇·<var>u</var> ≈ 0</p>
      <p><var>u</var>* è la velocità dopo la gravità. <var>q</var> è la pressione divisa per la densità.</p>
      <p id="measurements"></p>
      <p id="areas"></p>
    </section>
  </main>`;

const canvas = root.querySelector('canvas')!;
const scene = createRenderer(canvas, level);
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
let pending: Stroke[] = [];
let lastPoint: [number, number] | undefined;
let previous: Snapshot | undefined;
let arrived = 0;
let activePointer: number | undefined;
let inFlight = false;
let action: 'open' | 'reset' | undefined;
let failed = false;
let ready = false;
let start = 0;
let physics = 0, copies = 0, delivery = 0, rendered = 0, trips = 0, ticks = 0, frames = 0, bytes = 0;
const format = new Intl.NumberFormat('it', {maximumFractionDigits: 3});

function redraw() {
  const before = performance.now();
  scene(snapshot, cursor, previous, arrived);
  rendered += performance.now() - before;
  frames++;
}

function syncControls() {
  open.disabled = failed || snapshot?.phase !== 'planning' || action !== undefined;
  restart.disabled = !ready || action === 'reset';
}

async function request(command: Command) {
  inFlight = true;
  if (command.type === 'reset' || command.type === 'init') {
    pending = [];
    cursor = [(level.dam[0] + level.dam[2]) / 2, level.diggable[3] - .5];
    lastPoint = undefined;
    activePointer = undefined;
    reveal.hidden = true;
    physics = copies = delivery = rendered = trips = ticks = frames = bytes = 0;
  }
  try {
    const result = await client.request(command);
    previous = snapshot?.phase === 'running' && result.snapshot.phase === 'running' ? snapshot : undefined;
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
      planning: 'Scava dalla diga, aggira la roccia e guida l’acqua al laghetto.',
      running: 'Osserva la corrente e i tre oggetti lungo il percorso.',
      won: 'Hai raccolto la ghianda, la foglia e la pigna.',
      lost: 'Ricomincia e traccia un canale verso il laghetto, passando per i tre oggetti.',
    }[phase];
    if (hint.textContent !== instruction) hint.textContent = instruction;
    const ended = phase === 'won' || phase === 'lost';
    reveal.hidden = !ended;
    if (!previous || ended) redraw();
    if (ended) {
      measurements.textContent = `In ${format.format(snapshot.time)} s il laghetto ha raggiunto ${format.format(snapshot.peakPond)} m² d’acqua. La divergenza massima nelle celle liquide all’ultimo passo è ${snapshot.divergence.toExponential(2)} s⁻¹.`;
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
  pending.push([lastPoint ?? point, point]);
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
  cursor = pointer(event);
  if (activePointer === event.pointerId) queuePoint(cursor);
  else redraw();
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
window.addEventListener('pagehide', event => { if (!event.persisted) client.dispose(); });

function frame(now: number) {
  if (!inFlight && action === 'reset') void request({type: 'reset'});
  else if (!inFlight && !failed && snapshot) {
    if (snapshot.phase === 'planning' && pending.length)
      void request({type: 'dig', strokes: pending.splice(0)});
    else if (action === 'open') void request({type: 'open'});
    else if (snapshot.phase === 'running') {
      const due = Math.floor((Math.min(timeLimit, (now - start) / 1000) - snapshot.time) / dt + 1e-8);
      if (due > 0) void request({type: 'tick', steps: Math.min(due, 6)});
    }
  }
  if (previous && snapshot?.phase === 'running' && now - arrived <= 45) redraw();
  requestAnimationFrame(frame);
}

scene();
if (import.meta.env.VITE_RUSCELLO_UI_ONLY === '1') {
  status.textContent = 'Anteprima dell’interfaccia. Avvia il gioco con npm run dev:game.';
  hint.textContent = '';
} else {
  void request({type: 'init', moduleUrl, level});
}
requestAnimationFrame(frame);
