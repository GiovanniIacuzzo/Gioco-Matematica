import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dt, digStroke, eachCell, metres, outcome, stepLimit } from '../../apps/web/src/game/session.ts';

import { route, alternate, wrong, touchPoints } from '../fixtures/vertical-routes.mjs';

const level = JSON.parse(readFileSync(new URL('../../content/levels/01-first-stream.json', import.meta.url)));
const d = level.domain;
const regions = [...level.collectibles.map(item => item.region), level.target.region].map(r => metres(d, r));
regions.push([0, 0, d.widthM, d.heightM]);
const cli = fileURLToPath(new URL('../../build/native-release/apps/sim-cli/ruscello-sim', import.meta.url));

function solids(path) {
  const result = new Map();
  for (const rect of [...level.terrain, level.diggable])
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

function native(terrain) {
  const lines = [[d.widthM, d.heightM, d.nx, d.ny, dt, terrain.length, stepLimit, regions.length],
    ...terrain, level.initialWater, ...regions];
  const result = spawnSync(cli, ['--trace'], {input: lines.map(line => line.join(' ')).join('\n'), encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr || String(result.error));
  return JSON.parse(result.stdout);
}

function evaluate(rows) {
  const collected = level.collectibles.map(() => false);
  let peak = 0;
  let step = 0;
  let phase = 'running';
  for (const row of rows) {
    step++;
    for (let i = 0; i < collected.length; i++) collected[i] ||= row[i] > 0;
    peak = Math.max(peak, row[3]);
    phase = outcome(step, row[3], level.target.areaM2, collected);
    if (phase !== 'running') break;
  }
  return {phase, step, peak, collected};
}

for (const [label, path, win] of [
  ['Intatto', [], false], ['Canale guidato', route, true], ['Variante', alternate, true], ['Tocchi', 'touch', true],
  ['Scavo nel fondo cieco', wrong, false], ['Rimozione totale', 'all', false],
]) {
  const terrain = solids(path);
  const reference = native(terrain);
  const expected = evaluate(reference.trace);
  assert.ok(reference.trace.every(row => row[4] === 1.75));
  assert.equal(expected.phase, win ? 'won' : 'lost');
  if (label === 'Rimozione totale') assert.ok(expected.peak < level.target.areaM2);
  console.log(label, expected, { physicsMs: reference.physicsMs, maxDivergence: reference.maxDivergence,
    peakAreas: reference.peakAreas });
  if (process.argv.includes('--wasm')) {
    const { default: createModule } = await import('../../apps/web/public/wasm/ruscello.js');
    const wasm = await createModule();
    assert.equal(wasm._ruscello_api_version(), 3);
    const pointer = wasm._malloc(4);
    assert.ok(pointer);
    let handle = 0;
    try {
      assert.equal(wasm._ruscello_create(pointer), 0);
      handle = wasm.HEAPU32[pointer >>> 2];
      assert.ok(handle);
      assert.equal(wasm._ruscello_reset(handle, d.widthM, d.heightM, d.nx, d.ny, dt), 0);
      for (const [x, y] of terrain) assert.equal(wasm._ruscello_set_solid(handle, x, y, 1), 0);
      assert.equal(wasm._ruscello_seed(handle, ...level.initialWater), 0);
      const count = wasm._ruscello_marker_count(handle);
      const positions = wasm._malloc(count * 8);
      assert.ok(positions && count > 0);
      assert.equal(wasm._ruscello_copy_markers(handle, positions, count * 2 - 1), 1);
      const trace = [];
      for (let i = 0; i < stepLimit; i++) {
        assert.equal(wasm._ruscello_advance(handle, dt), 0);
        const row = regions.map(rect => wasm._ruscello_area(handle, ...rect));
        trace.push(row);
        // A single marker is the smallest area difference the measure can resolve.
        const quantum = (d.widthM / d.nx) * (d.heightM / d.ny) / 4;
        for (let j = 0; j < row.length; j++)
          assert.ok(Math.abs(row[j] - reference.trace[i][j]) <= quantum, `Step ${i} region ${j}`);
      }
      assert.equal(evaluate(trace).phase, expected.phase);
      assert.equal(wasm._ruscello_copy_markers(handle, positions, count * 2), 0);
      const xy = wasm.HEAPF32.subarray(positions / 4, positions / 4 + count * 2);
      const blocked = new Set(terrain.map(([x, y]) => y * d.nx + x));
      for (let i = 0; i < xy.length; i += 2) {
        const [x, y] = [xy[i], xy[i+1]];
        assert.ok(x >= 0 && x < d.widthM && y >= 0 && y < d.heightM);
        assert.ok(!blocked.has(Math.floor(y * d.ny / d.heightM) * d.nx + Math.floor(x * d.nx / d.widthM)));
      }
      wasm._free(positions);
    } finally {
      if (handle) wasm._ruscello_destroy(handle);
      wasm._free(pointer);
    }
  }
}
