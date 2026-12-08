import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Attempt, dt, digStroke, eachCell, metres, score } from '../../apps/web/src/game/session.ts';
import { route, alternate, wrong, touchPoints, innerDetour } from '../fixtures/vertical-routes.mjs';

const cli = fileURLToPath(new URL('../../build/native-release/apps/sim-cli/ruscello-sim', import.meta.url));
const steps = 720; // Observation window for tests only.
const files = ['01-first-stream', '02-stone-switchback', '03-sliding-screen'];
const wasm = process.argv.includes('--wasm')
  ? await (await import('../../apps/web/public/wasm/ruscello.js')).default() : undefined;
if (wasm) assert.equal(wasm._ruscello_api_version(), 5);

function solids(level, path) {
  const d = level.domain;
  const result = new Map();
  for (const rect of [level.diggable, ...level.terrain])
    eachCell(rect, (x, y) => result.set(y * d.nx + x, [x, y]));
  const remove = (x, y) => result.delete(y * d.nx + x);
  if (path === 'all') {
    eachCell(level.diggable, remove);
    for (const rect of level.terrain)
      eachCell(rect, (x, y) => result.set(y * d.nx + x, [x, y]));
  } else if (path === 'touch') {
    for (const point of touchPoints(route)) digStroke(level, [point, point], remove);
  } else {
    for (let i = 1; i < path.length; i++) digStroke(level, [path[i-1], path[i]], remove);
  }
  return [...result.values()];
}

function evaluate(level, rows) {
  const attempt = new Attempt();
  attempt.open();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    attempt.observe((i+1)*dt, row[3], row.slice(0, 3).map(a => a > 0), row[5], row[6], level);
  }
  if (level.screen) assert.equal(attempt.phase, 'running');
  attempt.finish(level);
  return {phase: attempt.phase, peak: attempt.peakPond, collected: attempt.collected,
    completion: attempt.completion, score: score(attempt.peakPond, level.target.areaM2, attempt.collected).total};
}

for (const [index, file] of files.entries()) {
  const level = JSON.parse(readFileSync(new URL(`../../content/levels/${file}.json`, import.meta.url)));
  const d = level.domain;
  const regions = [...level.collectibles.map(item => item.region), level.target.region].map(r => metres(d, r));
  regions.push([0, 0, d.widthM, d.heightM]);
  const s = level.screen;
  const screen = s ? [s.row, s.left, s.width, s.travel, s.interval] : [0,0,0,0,0];
  const scenarios = index === 0
    ? [['Intatto', [], false], ['Canale', route, true], ['Variante', alternate, true],
      ['Tocchi', 'touch', true], ['Fondo cieco', wrong, false], ['Rimozione totale', 'all', false]]
    : index === 1
      ? [['Deviazione', alternate, true], ['Varco interno', innerDetour, true], ['Traccia del primo livello', route, false], ['Fondo cieco', wrong, false]]
      : [['Canale', route, true], ['Fondo cieco', wrong, false]];
  for (const [label, path, win] of scenarios) {
    const terrain = solids(level, path);
    const lines = [[d.widthM,d.heightM,d.nx,d.ny,dt,terrain.length,steps,regions.length],
      ...terrain, level.initialWater, screen, ...regions];
    const native = spawnSync(cli, ['--campaign'], {
      input: lines.map(line => line.join(' ')).join('\n'), encoding: 'utf8',
    });
    assert.equal(native.status, 0, native.stderr || String(native.error));
    const reference = JSON.parse(native.stdout);
    assert.ok(reference.trace.every(row => row[4] === 1.75));
    const expected = evaluate(level, reference.trace);
    console.log(file, label, expected, {physicsMs: reference.physicsMs, maxDivergence: reference.maxDivergence});
    if (s && win) {
      const control = [...lines];
      control[terrain.length + 2] = [0,0,0,0,0];
      const result = spawnSync(cli, ['--campaign'], {
        input: control.map(line => line.join(' ')).join('\n'), encoding: 'utf8',
      });
      assert.equal(result.status, 0, result.stderr);
      console.log('Same level without screen', {physicsMs: JSON.parse(result.stdout).physicsMs});
    }
    assert.equal(expected.phase, win ? 'won' : 'lost');
    if (!wasm) continue;
    const ptr = wasm._malloc(4);
    assert.ok(ptr);
    let handle = 0;
    try {
      assert.equal(wasm._ruscello_create(ptr), 0);
      handle = wasm.HEAPU32[ptr >>> 2];
      assert.equal(wasm._ruscello_reset(handle, d.widthM,d.heightM,d.nx,d.ny,dt), 0);
      for (const [x,y] of terrain) assert.equal(wasm._ruscello_set_solid(handle,x,y,1), 0);
      assert.equal(wasm._ruscello_seed(handle,...level.initialWater), 0);
      if (s) assert.equal(wasm._ruscello_set_screen(handle, ...screen), 0);
      const trace = [];
      for (let i = 0; i < steps; i++) {
        assert.equal(wasm._ruscello_advance(handle,dt), 0);
        const row = regions.map(rect => wasm._ruscello_area(handle,...rect));
        row.push(wasm._ruscello_rms_speed(handle), wasm._ruscello_max_speed(handle), wasm._ruscello_screen_left(handle));
        trace.push(row);
        const quantum = (d.widthM / d.nx) * (d.heightM / d.ny) / 4;
        for (let j = 0; j < regions.length; j++)
          assert.ok(Math.abs(row[j] - reference.trace[i][j]) <= quantum, `Step ${i} region ${j}`);
        assert.ok(Math.abs(row[5] - reference.trace[i][5]) < 1e-8);
        assert.ok(Math.abs(row[6] - reference.trace[i][6]) < 1e-8);
        assert.equal(row[7], reference.trace[i][7]);
        assert.equal(row[4], 1.75);
      }
      assert.deepEqual(evaluate(level, trace), expected);
    } finally {
      if (handle) wasm._ruscello_destroy(handle);
      wasm._free(ptr);
    }
  }
}

// The upper half is dug before opening. The lower half is removed at a step boundary.
{
  const level = JSON.parse(readFileSync(new URL('../../content/levels/01-first-stream.json', import.meta.url)));
  const d = level.domain;
  const full = new Set(solids(level,route).map(([x,y]) => y*d.nx+x));
  const scheduled = solids(level,route.slice(0,5)).filter(([x,y]) => !full.has(y*d.nx+x))
    .map(([x,y]) => y*d.nx+x);
  assert.ok(scheduled.length > 10);
  const terrain = [...full].map(i => [i % d.nx, Math.floor(i / d.nx)]);
  const regions = [...level.collectibles.map(item => item.region),level.target.region].map(r => metres(d,r));
  regions.push([0,0,d.widthM,d.heightM]);
  const editStep = 115;
  const lines = [[d.widthM,d.heightM,d.nx,d.ny,dt,terrain.length,steps,regions.length],
    ...terrain,level.initialWater,[0,0,0,0,0],[editStep,scheduled.length,...scheduled],...regions];
  const native = spawnSync(cli,['--live'],{input:lines.map(row => row.join(' ')).join('\n'),encoding:'utf8'});
  assert.equal(native.status,0,native.stderr);
  const reference = JSON.parse(native.stdout);
  assert.ok(reference.trace.every(row => row[4] === 1.75));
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
      for (const [x,y] of terrain) assert.equal(wasm._ruscello_set_solid(handle,x,y,1),0);
      for (const cell of scheduled) assert.equal(wasm._ruscello_set_diggable(handle,cell%d.nx,Math.floor(cell/d.nx)),0);
      assert.equal(wasm._ruscello_seed(handle,...level.initialWater),0);
      wasm.HEAPU32.set(scheduled,cells>>>2);
      for (let i=0; i<steps; i++) {
        if (i===editStep) assert.equal(wasm._ruscello_excavate(handle,cells,scheduled.length),0);
        assert.equal(wasm._ruscello_advance(handle,dt),0);
        assert.equal(wasm._ruscello_area(handle,...regions[4]),1.75);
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
