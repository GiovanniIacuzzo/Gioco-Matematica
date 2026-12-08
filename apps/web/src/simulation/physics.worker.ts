import { Engine } from '../../../../bindings/typescript/engine';
import { Attempt, dt, eachCell, inside, metres } from '../game/session';
import type { Level } from '../game/session';
import type { EngineRequest, EngineResponse, Snapshot } from './protocol';

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
  postMessage: (message: EngineResponse, transfer?: Transferable[]) => void;
};

let engine: Engine | undefined;
let level: Level;
let attempt = new Attempt();
let currentSession = -1;
let initialArea = 0;

function reset(e: Engine) {
  e.reset(level.domain, dt);
  const fill = (x: number, y: number) => e.solid(x, y, true);
  level.terrain.forEach(rect => eachCell(rect, fill));
  eachCell(level.dam, fill);
  eachCell(level.diggable, (x, y) => {
    if (!inside(level.dam,x,y) && !level.terrain.some(rect => inside(rect,x,y))) e.diggable(x,y);
  });
  e.seed(level.initialWater);
  initialArea=e.area([0,0,level.domain.widthM,level.domain.heightM]);
  for (const obstacle of level.movingObstacles) e.movingBarrier(obstacle);
  attempt = new Attempt();
}

scope.onmessage = async ({ data: { id, session, command } }) => {
  const received = performance.now();
  let physicsMs = 0;
  try {
    const resetting = command.type === 'init' || command.type === 'reset';
    if (resetting ? session <= currentSession : session !== currentSession)
      throw new Error('Richiesta di un tentativo precedente.');
    if (resetting) currentSession = session;
    if (command.type === 'init') {
      engine = await Engine.load(command.moduleUrl);
      level = command.level;
      reset(engine);
    }
    const e = engine;
    if (!e) throw new Error('Il motore non è stato caricato.');
    if (command.type === 'reset') { level = command.level; reset(e); }
    if ('cells' in command && (attempt.phase === 'planning' || attempt.phase === 'running') &&
        e.excavate(command.cells)) attempt.terrainChanged(e.time());
    if (command.type === 'open' && attempt.phase === 'planning') {
      eachCell(level.dam, (x, y) => e.solid(x, y, false));
      attempt.open();
    }
    if (command.type === 'finish') attempt.finish(level);
    if (command.type === 'settle' && attempt.quietReady) attempt.finish(level, 'quiet');
    const d = level.domain;
    if (command.type === 'tick') {
      const zones = level.collectibles.map(item => metres(d, item.region));
      const target = metres(d, level.target.region);
      for (let i = 0; i < command.steps && attempt.phase === 'running'; i++) {
        const start = performance.now();
        e.step(dt);
        physicsMs += performance.now() - start;
        attempt.observe(e.time(), e.area(target), zones.map(r => e.area(r) > 0),
          e.rmsSpeed(), e.maxSpeed(), level, true);
      }
    }
    const start = performance.now();
    const soil = e.soil(d.nx * d.ny);
    const markers = e.markers();
    const copyMs = performance.now() - start;
    const {phase, collected, pond, peakPond, completion} = attempt;
    const cellArea = d.widthM / d.nx * (d.heightM / d.ny);
    const movingObstacles = e.movingBarriers();
    const snapshot: Snapshot = { soil, markers, movingObstacles, phase, collected, pond, peakPond, time: e.time(),
      completion, quietReady: attempt.quietReady, geometryRevision: e.geometryRevision(), speedRms: e.rmsSpeed(), speedMax: e.maxSpeed(),
      divergence: e.divergence(), physicsMs, copyMs, workerMs: 0,
      markerArea: e.area([0, 0, d.widthM, d.heightM]), initialArea,
      occupiedArea: e.occupiedCells(d.nx * d.ny) * cellArea };
    snapshot.workerMs = performance.now() - received;
    scope.postMessage({id, session, snapshot}, [soil.buffer, markers.buffer, movingObstacles.buffer]);
  } catch (error) {
    scope.postMessage({id, session, error: command.type === 'init'
      ? 'Motore non disponibile o incompleto. Ricarica con la connessione attiva oppure avvia il gioco con npm run dev:game.'
      : error instanceof Error ? error.message : 'Errore della simulazione.'});
  }
};
