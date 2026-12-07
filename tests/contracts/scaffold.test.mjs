import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('draft level cannot be mistaken for a playable level', () => {
  const level = JSON.parse(readFileSync('content/levels/01-first-stream.json', 'utf8'));
  assert.equal(level.status, 'draft');
  assert.equal(level.target, null);
  assert.deepEqual(level.initialWater, []);
});
test('no asset is silently referenced without an inventory', () => {
  const manifest = JSON.parse(readFileSync('assets/manifests/assets.json', 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(manifest.assets, []);
});
