import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crossesBarrier, visibleNeighbor } from '../web/rendering/liquid.ts';
import { Attempt, digStroke, dt, minimumShovelM, outcome, score, shovelRadiusM } from '../web/game/session.ts';

test('level declares one compact course and three opportunities for collection', () => {
  const level = JSON.parse(readFileSync('games/ruscello/content/levels/01-first-stream.json', 'utf8'));
  assert.equal(level.schemaVersion, 3);
  assert.equal(level.status, 'playable');
  assert.equal(level.collectibles.length, 3);
  assert.ok(level.target.areaM2 > 0);
});

test('a circular dab excludes square corners and a rapid stroke stays connected', () => {
  const level = JSON.parse(readFileSync('games/ruscello/content/levels/01-first-stream.json', 'utf8'));
  const dab = new Set();
  digStroke(level, [[26.5, 25.5], [26.5, 25.5]], (x, y) => dab.add(`${x},${y}`));
  assert.ok(dab.has('28,25'));
  assert.ok(!dab.has('28,27'));
  const stroke = new Set();
  digStroke(level, [[28.5, 48], [28.5, 11]], (x, y) => stroke.add(`${x},${y}`));
  for (let y = 11; y < 48; y++) assert.ok(stroke.has(`28,${y}`));
  digStroke(level, [[18, 30], [18, 42]], (x, y) => {
    assert.ok(!(x >= 12 && x < 25 && y >= 35 && y < 38));
  });
});

const first = JSON.parse(readFileSync('games/ruscello/content/levels/01-first-stream.json', 'utf8'));

test('score counts peak retention once and ignores elapsed time', () => {
  const attempt = new Attempt();
  attempt.open();
  for (const [i, water] of [.6, .2, .6, .3].entries())
    attempt.observe(i*dt, water, [true, false, false], 1, 1, first);
  assert.equal(attempt.peakPond, .6);
  assert.deepEqual(score(attempt.peakPond, 1, attempt.collected), {water:42, objects:10, total:52});
  attempt.finish(first);
  assert.equal(attempt.phase, 'lost');
  assert.equal(attempt.completion, 'manual');
  assert.equal(outcome(1, 1, [true,true,true]), 'won');
  assert.equal(outcome(1, 1, [true,true,false]), 'lost');
});

test('quiet requires persistence, detects a fast minority and excludes moving barriers', () => {
  const attempt = new Attempt();
  attempt.open();
  for (let i=0; i<200; i++) attempt.observe(i*dt, 1, [true,true,true], 0, 0, first);
  assert.equal(attempt.phase, 'running');
  for (let i=0; i<240; i++) attempt.observe(2+i*dt, 1, [], .001, .2, first);
  assert.equal(attempt.phase, 'running');
  for (let i=0; i<151; i++) attempt.observe(4+i*dt, 1, [], .001, .02, first);
  assert.equal(attempt.phase, 'won');
  assert.equal(attempt.completion, 'quiet');
  const periodic = new Attempt();
  periodic.open();
  const level = {...first, movingObstacles:[{id:1,row:10,left:1,width:3,travel:10,interval:2,phaseSteps:0}]};
  for (let i=0; i<1000; i++) periodic.observe(i*dt, 1, [true,true,true], 0, 0, level);
  assert.equal(periodic.phase, 'running');
  periodic.finish(level);
  assert.equal(periodic.phase, 'won');
});

test('minimum shovel opens a connected path while maximum removes more soil', () => {
  const run = radius => {
    const cells = new Set();
    digStroke(first, [[28.5, 48], [28.5, 11]], (x,y) => cells.add(`${x},${y}`), radius);
    return cells;
  };
  const small = run(minimumShovelM), large = run(shovelRadiusM);
  assert.ok(large.size > small.size);
  for (let y=11; y<48; y++) assert.ok(small.has(`28,${y}`));
  assert.equal(run(.01).size, 0);
  assert.deepEqual(run(shovelRadiusM + Number.EPSILON), large);
});

test('asset inventory identifies external assets', () => {
  const manifest = JSON.parse(readFileSync('assets/manifests/assets.json', 'utf8'));
  assert.equal(manifest.schemaVersion, 1);
  for (const asset of manifest.assets) {
    assert.equal(asset.provenance, 'original');
    assert.ok(readFileSync(asset.source).length > 0);
    assert.equal(readFileSync(asset.runtime).subarray(1,4).toString(), 'PNG');
  }
});

test('visual support is clipped by a solid wall and its corners', () => {
  const soil = new Uint8Array(9);
  soil[1] = 1;
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 1, 0), false);
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 1, 1), false);
  assert.equal(visibleNeighbor(soil, 3, 0, 0, 0, 1), true);
});

test('visual interpolation and smoothing cannot connect through multiple mobile plates', () => {
  const edge = {row: 10, left: 3, right: 7};
  assert.ok(crossesBarrier([edge], 5, 9.5, 5.3, 10.5));
  assert.ok(!crossesBarrier([edge], 8, 9.5, 8.3, 10.5));
  assert.ok(!crossesBarrier([edge], 5, 10.5, 5, 11));
  assert.ok(crossesBarrier([edge,{row:14,left:1,right:3}],2,9,2,15));
});
