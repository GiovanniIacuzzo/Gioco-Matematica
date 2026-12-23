import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createResultsServer } from '../../tools/results/service.mjs';
import { newSharedSession, recordSharedAttempt, finalizeSharedSession } from '../../shared/session.ts';
import { report } from '../../shared/score.ts';
import {
  createCup,
  official,
  validOfficial,
  startHeat,
  closeHeat,
  recordHeat,
  stages,
  ids,
  advances,
} from '../../shared/cup.ts';
const marble = 'marble-star-challenge';
function team() {
  const s = newSharedSession('Équipe 1');
  s.cup = createCup('sfida', 6);
  return s;
}
test('Training stays out of official exports and medals', () => {
  const s = team();
  for (let i = 0; i < 3; i++)
    recordSharedAttempt(s, marble, i, {
      attemptId: crypto.randomUUID(),
      state: 'concluded',
      score: 100,
      details: { private: 'practice' },
    });
  assert.equal(s.total, 300);
  assert.equal(report(s).score100, 0);
  assert.equal(report(s).played, 0);
  assert.equal(official(s).games, undefined);
  assert.equal(s.state, 'active');
});
test('Same code selects three harder chapters per game', () => {
  for (const id of ids(team().cup))
    for (let i = 0; i < 100; i++) {
      const a = stages('a-' + i, id);
      assert.deepEqual(a, stages(' A-' + i + ' ', id));
      assert.deepEqual(
        a.map((x) => Math.floor((x - (id === marble ? 0 : 3)) / 5)),
        [1, 3, 5],
      );
    }
});
test('One timer per game, best score only, expiry exclusive and no restart', () => {
  const s = team(),
    c = s.cup;
  const t = Date.now();
  startHeat(c, marble, t);
  assert.throws(() => startHeat(c, 'ruscello', t));
  assert.ok(recordHeat(c, marble, 0, 90, t + 1));
  assert.equal(recordHeat(c, marble, 0, 20, t + 2), false);
  assert.equal(recordHeat(c, marble, 1, 100, t + 360000), false);
  closeHeat(c, marble, t + 400000);
  assert.equal(c.rounds[marble].end, t + 360000);
  assert.throws(() => startHeat(c, marble, t + 400000));
  assert.equal(report(s).score100, 10);
  assert.equal(report(s).played, 1);
  const copy = structuredClone(c);
  copy.rounds[marble].best[1] = 100;
  assert.equal(advances(c, copy), false);
});
test('Nine best scores are averaged without double rounding and the server freezes delivery', async (t) => {
  const s = team(),
    c = s.cup;
  const dir = await mkdtemp(join(tmpdir(), 'cup-')),
    server = createResultsServer({ resultsDirectory: dir });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  const post = (payload) =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/results', {
      method: 'POST',
      headers: { Origin: 'http://127.0.0.1:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.status);
  for (const id of ids(c)) {
    startHeat(c, id);
    for (let i = 0; i < 3; i++)
      recordHeat(c, id, i, id === 'curve-architect' ? 82.36 : id === 'ruscello' ? 60 : 100);
    s.revision++;
    assert.equal(await post(official(s)), 200);
    closeHeat(c, id);
  }
  finalizeSharedSession(s);
  const final = official(s);
  assert.ok(validOfficial(final));
  assert.equal(await post({ ...final, result: { score100: 0 }, games: { ignored: true } }), 200);
  assert.equal(await post(final), 200);
  const saved = JSON.parse(await readFile(join(dir, s.sessionId + '.json'), 'utf8'));
  assert.equal(saved.result.score100, 80.8);
  assert.equal(saved.games, undefined);
  assert.equal(saved.result.complete, true);
  final.cup.rounds.ruscello.best[0] = 80;
  final.revision++;
  assert.equal(await post(final), 409);
  final.cup.rounds.ruscello.best[0] = 101;
  assert.equal(await post(final), 400);
});
