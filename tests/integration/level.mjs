import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Attempt, dt, digStroke, eachCell, metres, score } from '../../games/ruscello/web/game/session.ts';
import { route, alternate, wrong, touchPoints, innerDetour } from '../fixtures/vertical-routes.mjs';

const cli = fileURLToPath(new URL('../../build/native-release/games/ruscello/sim-cli/ruscello-sim', import.meta.url));
const steps = 720; // Observation window for tests only.
const files = ['01-first-stream', '02-stone-switchback', '03-sliding-screen'];
const wasm = process.argv.includes('--wasm')
  ? await (await import('../../apps/web/public/wasm/ruscello.js')).default() : undefined;
if (wasm) assert.equal(wasm._ruscello_api_version(), 6);

function geometry(level, path) {
  const d = level.domain;
  const fixed = new Map();
  const soil = new Map();
  for (const rect of level.terrain) eachCell(rect, (x,y) => fixed.set(y*d.nx+x,[x,y]));
  eachCell(level.diggable, (x,y) => {
    const index = y*d.nx+x;
    if (!fixed.has(index)) soil.set(index,[x,y]);
  });
  const dug = new Set();
  const remove = (x, y) => { const i=y*d.nx+x; if (soil.delete(i)) dug.add(i); };
  if (path === 'all') {
    eachCell(level.diggable, remove);
  } else if (path === 'touch') {
    for (const point of touchPoints(route)) digStroke(level, [point, point], remove);
  } else {
    for (let i = 1; i < path.length; i++) digStroke(level, [path[i-1], path[i]], remove);
  }
  return {fixed:[...fixed.values()],soil:[...soil.values()],dug};
}

function evaluate(level, rows) {
  const attempt = new Attempt();
  attempt.open();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    attempt.observe((i+1)*dt, row[3], row.slice(0, 3).map(a => a > 0), row[5], row[6], level);
  }
  if (level.movingObstacles.length) assert.equal(attempt.phase, 'running');
  attempt.finish(level);
  return {phase: attempt.phase, peak: attempt.peakPond, collected: attempt.collected,
    completion: attempt.completion, score: score(attempt.peakPond, level.target.areaM2, attempt.collected).total};
}

for (const [index, file] of files.entries()) {
  const level = JSON.parse(readFileSync(new URL(`../../games/ruscello/content/levels/${file}.json`, import.meta.url)));
  const d = level.domain;
  const regions = [...level.collectibles.map(item => item.region), level.target.region].map(r => metres(d, r));
  regions.push([0, 0, d.widthM, d.heightM]);
  const obstacles = level.movingObstacles;
  const scenarios = index === 0
    ? [['Intatto', []], ['Canale', route], ['Variante', alternate],
      ['Tocchi', 'touch'], ['Imperfetto', route.slice(0,5)], ['Fondo cieco', wrong], ['Rimozione totale', 'all']]
    : index === 1
      ? [['Deviazione', alternate], ['Varco interno', innerDetour], ['Traccia del primo livello', route], ['Fondo cieco', wrong], ['Rimozione totale', 'all']]
      : [['Canale', route], ['Alternativa', alternate], ['Imperfetto', route.slice(0,5)],
        ['Fondo cieco', wrong], ['Rimozione totale', 'all'], ['Controllo senza paratie',route,[]],
        ['Alternativa senza paratie',alternate,[]]];
  for (const [label, path, scenarioObstacles = obstacles] of scenarios) {
    const g = geometry(level, path);
    const lines = [[d.widthM,d.heightM,d.nx,d.ny,dt,g.fixed.length,g.soil.length,steps,regions.length],
      ...g.fixed, ...g.soil, level.initialWater, [scenarioObstacles.length],
      ...scenarioObstacles.map(o => [o.id,o.row,o.left,o.width,o.travel,o.interval,o.phaseSteps]), ...regions];
    const native = spawnSync(cli, ['--campaign'], {
      input: lines.map(line => line.join(' ')).join('\n'), encoding: 'utf8',
    });
    assert.equal(native.status, 0, native.stderr || String(native.error));
    const reference = JSON.parse(native.stdout);
      assert.equal(reference.initialArea, 1.21875, `${file} represented water changed`);
      assert.equal(reference.markerCount, 312, `${file} marker count changed`);
      assert.ok(reference.trace.every(row => row[4] === reference.initialArea));
    const expected = evaluate(level, reference.trace);
    console.log(file, label, expected, {physicsMs: reference.physicsMs, maxDivergence: reference.maxDivergence});
    if (label === 'Canale' || label === 'Deviazione' || (index===2&&label==='Canale'))
      assert.equal(expected.score,100,`${file}: reproducible successful player path`);
    if (label === 'Imperfetto' || label === 'Varco interno') assert.ok(expected.score>0&&expected.score<100,`${file}: partial route`);
    if (label === 'Fondo cieco') assert.equal(expected.score,0,`${file}: plausible wrong route`);
    if (label === 'Rimozione totale') assert.ok(expected.score<100,`${file}: indiscriminate removal must fail`);
    if(index===2&&label==='Alternativa') assert.ok(expected.score>0&&expected.score<100,`${file}: mobile-obstacle timing changes this route`);
    if(index===2&&label==='Alternativa senza paratie') assert.equal(expected.score,100,`${file}: same route works without moving barriers`);
    if (index===2&&label==='Controllo senza paratie') assert.equal(scenarioObstacles.length,0);
    if (!wasm) continue;
    const ptr = wasm._malloc(4);
    assert.ok(ptr);
    let handle = 0;
    try {
      assert.equal(wasm._ruscello_create(ptr), 0);
      handle = wasm.HEAPU32[ptr >>> 2];
      assert.equal(wasm._ruscello_reset(handle, d.widthM,d.heightM,d.nx,d.ny,dt), 0);
      for (const [x,y] of g.fixed) assert.equal(wasm._ruscello_set_solid(handle,x,y,1), 0);
      for (const [x,y] of g.soil) assert.equal(wasm._ruscello_set_diggable(handle,x,y), 0);
      assert.equal(wasm._ruscello_seed(handle,...level.initialWater), 0);
      for (const obstacle of scenarioObstacles)
        assert.equal(wasm._ruscello_set_moving_barrier(handle,obstacle.id,obstacle.row,obstacle.left,
          obstacle.width,obstacle.travel,obstacle.interval,obstacle.phaseSteps), 0);
      const trace = [];
      const barrierCount = wasm._ruscello_moving_barrier_count(handle);
      const barrierPtr = barrierCount ? wasm._malloc(barrierCount*4*4) : 0;
      assert.ok(!barrierCount || barrierPtr);
      for (let i = 0; i < steps; i++) {
        assert.equal(wasm._ruscello_advance(handle,dt), 0);
        const row = regions.map(rect => wasm._ruscello_area(handle,...rect));
        row.push(wasm._ruscello_rms_speed(handle), wasm._ruscello_max_speed(handle));
        if (barrierCount) {
          assert.equal(wasm._ruscello_copy_moving_barriers(handle,barrierPtr,barrierCount*4),0);
          row.push(...wasm.HEAPU32.slice(barrierPtr>>>2,(barrierPtr>>>2)+barrierCount*4));
        }
        trace.push(row);
        const quantum = (d.widthM / d.nx) * (d.heightM / d.ny) / 4;
        for (let j = 0; j < regions.length; j++)
          assert.ok(Math.abs(row[j] - reference.trace[i][j]) <= quantum, `Step ${i} region ${j}`);
        assert.ok(Math.abs(row[5] - reference.trace[i][5]) < 1e-8);
        assert.ok(Math.abs(row[6] - reference.trace[i][6]) < 1e-8);
        for (let j=regions.length+2; j<row.length; j++) assert.equal(row[j],reference.trace[i][j]);
        assert.ok(Math.abs(row[regions.length]-reference.trace[i][regions.length]) < 1e-8);
      }
      assert.deepEqual(evaluate(level, trace), expected);
      if (barrierPtr) wasm._free(barrierPtr);
    } finally {
      if (handle) wasm._ruscello_destroy(handle);
      wasm._free(ptr);
    }
  }
}

// The upper half is dug before opening. The lower half is removed at a step boundary.
{
  const level = JSON.parse(readFileSync(new URL('../../games/ruscello/content/levels/01-first-stream.json', import.meta.url)));
  const d = level.domain;
  const full = geometry(level,route);
  const partial = geometry(level,route.slice(0,5));
  const scheduled = [...full.dug].filter(i => !partial.dug.has(i));
  assert.ok(scheduled.length > 10);
  const fixed = full.fixed;
  const initialSoil = new Map(partial.soil.map(([x,y]) => [y*d.nx+x,[x,y]]));
  const regions = [...level.collectibles.map(item => item.region),level.target.region].map(r => metres(d,r));
  regions.push([0,0,d.widthM,d.heightM]);
  const editStep = 115;
  const lines = [[d.widthM,d.heightM,d.nx,d.ny,dt,fixed.length,initialSoil.size,steps,regions.length]];
  lines.push(...fixed);
  for (const cell of initialSoil.values()) lines.push(cell);
  lines.push(level.initialWater, [0], [editStep,scheduled.length,...scheduled], ...regions);
  const native = spawnSync(cli,['--live'],{input:lines.map(row => row.join(' ')).join('\n'),encoding:'utf8'});
  assert.equal(native.status,0,native.stderr);
  const reference = JSON.parse(native.stdout);
  assert.equal(reference.initialArea,1.21875);
  assert.ok(reference.trace.every(row => row[4] === reference.initialArea));
  assert.equal(reference.trace[editStep-1][3],0);
  assert.equal(evaluate(level,reference.trace).phase,'won');
  console.log('Live excavation', {cells:scheduled.length, step:editStep, peak:reference.peakAreas[3], physicsMs:reference.physicsMs});
  if (wasm) {
    const ptr = wasm._malloc(4);
    const cells = wasm._malloc(scheduled.length*4);
    assert.ok(ptr && cells);
    let handle = 0;
    try {
      assert.equal(wasm._ruscello_create(ptr),0);
      handle = wasm.HEAPU32[ptr>>>2];
      assert.equal(wasm._ruscello_reset(handle,d.widthM,d.heightM,d.nx,d.ny,dt),0);
      for (const [x,y] of fixed) assert.equal(wasm._ruscello_set_solid(handle,x,y,1),0);
      for (const [x,y] of initialSoil.values()) assert.equal(wasm._ruscello_set_diggable(handle,x,y),0);
      assert.equal(wasm._ruscello_seed(handle,...level.initialWater),0);
      wasm.HEAPU32.set(scheduled,cells>>>2);
      for (let i=0; i<steps; i++) {
        if (i===editStep) assert.equal(wasm._ruscello_excavate(handle,cells,scheduled.length),0);
        assert.equal(wasm._ruscello_advance(handle,dt),0);
        assert.equal(wasm._ruscello_area(handle,...regions[4]),reference.initialArea);
        for (const [j,rect] of regions.entries())
          assert.ok(Math.abs(wasm._ruscello_area(handle,...rect)-reference.trace[i][j]) <= .00390625);
      }
    } finally {
      if (handle) wasm._ruscello_destroy(handle);
      wasm._free(cells);
      wasm._free(ptr);
    }
  }
}
