import { Engine } from '../../../../bindings/typescript/engine';
import { digBrush, dt, eachCell, metres, outcome } from '../game/session';
import type { Level, Phase } from '../game/session';
import type { EngineRequest, EngineResponse, Snapshot } from './protocol';

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
  postMessage: (message: EngineResponse, transfer?: Transferable[]) => void;
};

let engine: Engine | undefined;
let level: Level;
let phase: Phase = 'planning';
let steps = 0;
let collected: boolean[] = [];
let pond = 0;
let peakPond = 0;

function reset(e: Engine) {
  e.reset(level.domain, dt);
  const fill = (x: number, y: number) => e.solid(x, y, true);
  level.terrain.forEach(rect => eachCell(rect, fill));
  eachCell(level.diggable, fill);
  eachCell(level.dam, fill);
  e.seed(level.initialWater);
  phase = 'planning';
  steps = 0;
  collected = level.collectibles.map(() => false);
  pond = peakPond = 0;
}

scope.onmessage = async ({ data: { id, command } }) => {
  const received = performance.now();
  let physicsMs = 0;
  try {
    if (command.type === 'init') {
      engine = await Engine.load(command.moduleUrl);
      level = command.level;
      reset(engine);
    }
    const e = engine;
    if (!e) throw new Error('Il motore non è stato caricato.');
    if (command.type === 'reset') reset(e);
    if (command.type === 'dig' && phase === 'planning') {
      for (const [x, y] of command.points)
        eachCell(digBrush(level.diggable, x, y), (a, b) => e.solid(a, b, false));
    }
    if (command.type === 'open' && phase === 'planning') {
      eachCell(level.dam, (x, y) => e.solid(x, y, false));
      phase = 'running';
    }
    const d = level.domain;
    if (command.type === 'tick') {
      const zones = level.collectibles.map(item => metres(d, item.region));
      const target = metres(d, level.target.region);
      for (let i = 0; i < command.steps && phase === 'running'; i++) {
        const start = performance.now();
        e.step(dt);
        physicsMs += performance.now() - start;
        steps++;
        collected = collected.map((got, j) => got || e.area(zones[j]!) > 0);
        pond = e.area(target);
        peakPond = Math.max(peakPond, pond);
        phase = outcome(steps, pond, level.target.areaM2, collected);
      }
    }
    const start = performance.now();
    const masks = e.masks(d.nx * d.ny);
    const copyMs = performance.now() - start;
    const finished = phase === 'won' || phase === 'lost';
    const cellArea = d.widthM / d.nx * (d.heightM / d.ny);
    const snapshot: Snapshot = { ...masks, phase, collected, pond, peakPond, time: e.time(),
      divergence: e.divergence(), physicsMs, copyMs, workerMs: 0,
      markerArea: finished ? e.area([0, 0, d.widthM, d.heightM]) : Number.NaN,
      occupiedArea: finished ? masks.water.reduce((count, wet) => count + wet, 0) * cellArea : Number.NaN };
    snapshot.workerMs = performance.now() - received;
    scope.postMessage({id, snapshot}, [masks.soil.buffer, masks.water.buffer]);
  } catch (error) {
    scope.postMessage({id, error: command.type === 'init'
      ? 'Motore non disponibile o incompleto. Ricarica con la connessione attiva oppure avvia il gioco con npm run dev:game.'
      : error instanceof Error ? error.message : 'Errore della simulazione.'});
  }
};
