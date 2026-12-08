import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { visibleNeighbor } from '../../apps/web/src/rendering/liquid.ts';
import { digStroke, outcome, stepLimit } from '../../apps/web/src/game/session.ts';

test('level declares one compact course and three opportunities for collection', () => {
  const level = JSON.parse(readFileSync('content/levels/01-first-stream.json', 'utf8'));
  assert.equal(level.schemaVersion, 2);
  assert.equal(level.status, 'playable');
  assert.equal(level.collectibles.length, 3);
  assert.ok(level.target.areaM2 > 0);
});

test('a circular dab excludes square corners and a rapid stroke stays connected', () => {
  const level = JSON.parse(readFileSync('content/levels/01-first-stream.json', 'utf8'));
  const dab = new Set();
  digStroke(level, [[26.5, 25.5], [26.5, 25.5]], (x, y) => dab.add(`${x},${y}`));
  assert.ok(dab.has('29,25'));
  assert.ok(!dab.has('29,28'));
  const stroke = new Set();
  digStroke(level, [[28.5, 48], [28.5, 11]], (x, y) => stroke.add(`${x},${y}`));
  for (let y = 11; y < 48; y++) assert.ok(stroke.has(`28,${y}`));
  digStroke(level, [[18, 30], [18, 42]], (x, y) => {
    assert.ok(!(x >= 12 && x < 25 && y >= 35 && y < 38));
  });
});

test('victory requires all items and enough water, including at the final step', () => {
  assert.equal(outcome(1, 2, 1, [true, false, true]), 'running');
  assert.equal(outcome(1, 0.9, 1, [true, true, true]), 'running');
  assert.equal(outcome(stepLimit, 1, 1, [true, true, true]), 'won');
  assert.equal(outcome(stepLimit, 1, 1, [true, false, true]), 'lost');
  assert.equal(outcome(stepLimit, 0.9, 1, [true, true, true]), 'lost');
});

test('asset inventory identifies external assets', () => {
  const manifest = JSON.parse(readFileSync('assets/manifests/assets.json', 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(manifest.assets, []);
});

test('visual support is clipped by a solid wall and its corners', () => {
  const soil = new Uint8Array(9);
  soil[1] = 1;
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 1, 0), false);
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 1, 1), false);
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 0, 1), true);
});
