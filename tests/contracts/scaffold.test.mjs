import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { digBrush, eachCell, outcome, stepLimit } from '../../apps/web/src/game/session.ts';

test('level declares one compact course and three opportunities for collection', () => {
  const level = JSON.parse(readFileSync('content/levels/01-first-stream.json', 'utf8'));
  assert.equal(level.schemaVersion, 2);
  assert.equal(level.status, 'playable');
  assert.equal(level.collectibles.length, 3);
  assert.ok(level.target.areaM2 > 0);
});

test('one continuous drag removes five rows within the editable cells', () => {
  const cells = new Set();
  for (let x = 16; x <= 25; x++)
    eachCell(digBrush([17, 20, 25, 33], x, 22), (col, row) => {
      assert.ok(col >= 17 && col < 25 && row >= 20 && row < 25);
      cells.add(`${col},${row}`);
    });
  assert.equal(cells.size, 40);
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
