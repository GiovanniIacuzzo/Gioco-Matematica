import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dt, digBrush, eachCell, metres, outcome, stepLimit } from '../../apps/web/src/game/session.ts';

const level = JSON.parse(readFileSync(new URL('../../content/levels/01-first-stream.json', import.meta.url)));
const d = level.domain;
const regions = [...level.collectibles.map(item => item.region), level.target.region].map(r => metres(d, r));
const cli = fileURLToPath(new URL('../../build/native-release/apps/sim-cli/ruscello-sim', import.meta.url));

function solids(dug) {
  const result = new Map();
  for (const rect of [...level.terrain, level.diggable])
    eachCell(rect, (x, y) => result.set(y * d.nx + x, [x, y]));
  if (dug)
    for (let point = 17; point < 25; point++)
      eachCell(digBrush(level.diggable, point, 22), (x, y) => result.delete(y * d.nx + x));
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

for (const dug of [false, true]) {
  const terrain = solids(dug);
  const reference = native(terrain);
  const expected = evaluate(reference.trace);
  assert.equal(expected.phase, dug ? 'won' : 'lost');
  console.log(dug ? 'Scavato' : 'Intatto', expected,
    { physicsMs: reference.physicsMs, maxDivergence: reference.maxDivergence });
  if (process.argv.includes('--wasm')) {
    const { default: createModule } = await import('../../apps/web/public/wasm/ruscello.js');
    const wasm = await createModule();
    assert.equal(wasm._ruscello_api_version(), 2);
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
    } finally {
      if (handle) wasm._ruscello_destroy(handle);
      wasm._free(pointer);
    }
  }
}
