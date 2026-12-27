import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atlas } from '../web/atlas.ts';
import { Flight, points, drawCode } from '../web/mission.ts';
import { tournament, saveBest, total, rank } from '../web/competition.ts';

test('Six groups of five missions, with legal coordinates and curve budgets', () => {
  assert.equal(new Set(atlas.map((m) => m.id)).size, 30);
  for (const [i, m] of atlas.entries()) {
    assert.equal(m.group, Math.floor(i / 5));
    assert.ok(m.par >= 1 && m.maxCurves >= m.par);
    for (const [x, y] of [m.start, ...m.stars, ...m.zones.map((z) => z.center)])
      assert.ok(x > 0 && x < 10 && y > 0 && y < 10, m.title);
    if (m.second) assert.equal(m.split, 3);
  }
});
test('Tournament codes replay across teams and select distinct bands', () => {
  for (let i = 0; i < 100; i++) {
    const stages = drawCode('Arena-' + i);
    assert.deepEqual(stages, drawCode(' ARENA-' + i + ' '));
    assert.deepEqual(
      stages.map((n) => Math.floor(n / 5)),
      [2, 1, 3, 4, 5],
    );
  }
});
test('Scoring separates star value, efficiency and bonus', () => {
  assert.equal(points([true, false, false, false], 1, 1).total, 26);
  assert.equal(points([true, true, true, true], 2, 1).total, 95);
  assert.equal(points([true, true, true, false], 1, 1).total, 95);
  assert.equal(points([true, true, true, true, true, true], 2, 2).total, 100);
});
test('Lower scores never erase a best result and ties use elapsed time', () => {
  const a = tournament('A', 'TEST', 6),
    b = tournament('B', 'TEST', 6);
  saveBest(a.best, 0, { points: 50 });
  saveBest(a.best, 0, { points: 35 });
  saveBest(b.best, 0, { points: 50 });
  assert.equal(total(a.best), 50);
  assert.equal(rank([a, b]).length, 0);
  a.end = a.start + 500;
  b.end = b.start + 400;
  assert.deepEqual(
    rank([a, b]).map((x) => x.name),
    ['B', 'A'],
  );
});
test('A later star is ignored until the first is taken; red zones stop a crossing', () => {
  const f = new Flight();
  f.level = {
    stars: [
      [4, 5],
      [2, 5],
    ],
    ordered: true,
    zones: [],
  };
  f.hit = [false, false];
  f.stopped = [''];
  f.states = [{ x: 1, y: 5, time: 0, running: true }];
  f.engines.push({ step: () => ({ x: 3, y: 5, time: 1 / 240, running: true }) });
  f.step();
  assert.deepEqual(f.hit, [false, false]);
  f.level.zones.push({ center: [4, 5], r: 0.2, travel: 0 });
  f.engines[0].step = () => ({ x: 5, y: 5, time: 2 / 240, running: true });
  f.step();
  assert.equal(f.running, false);
  assert.deepEqual(f.hit, [false, false]);
});
import { readStandings } from '../web/competition.ts';
test('Local rankings reject incompatible events and incorrect scores', () => {
  const r = tournament('A', 'ISTITUTO', 12);
  r.end = r.start + 123;
  const k = r.stages[0];
  r.best[k] = { mission: atlas[k].id, points: 100, bonus: 5, efficiency: 15, stars: 80, curves: [] };
  const load = () =>
    readStandings(
      JSON.stringify({ version: 2, standings: [r] }),
      'ISTITUTO',
      12,
      atlas.map((x) => x.id),
    );
  assert.equal(total(load()[0].best), 100);
  r.best[k].points = 101;
  assert.throws(load);
  r.minutes = 6;
  assert.throws(load);
});
