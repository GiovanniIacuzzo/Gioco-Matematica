import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { report } from '../../shared/score.ts';
import { newSharedSession, recordSharedAttempt } from '../../shared/session.ts';
import { levels } from '../../games/ruscello/web/hydro/levels.ts';
import { empty } from '../../games/ruscello/web/hydro/model.ts';
import { createResultsServer, validateCollectionSession } from '../../tools/results/service.mjs';
function play(s, id, i) {
  const l = levels[i],
    n = [2, 2, 3][i];
  const [prefix, details] =
    id === 'ruscello'
      ? [
          'hydro',
          {
            ...empty(l),
            litres: l.targets,
            tank: 100 - l.targets.reduce((a, b) => a + b),
            stars: l.stars.map(() => true),
            used: l.par,
          },
        ]
      : id === 'curve-architect'
        ? ['curve', { maximumStars: n, collectedStars: n, goal: true, used: [1, 1, 2][i] }]
        : ['marble', { maximumStars: 3, collectedStars: 3 }];
  return recordSharedAttempt(s, id, i, {
    attemptId: crypto.randomUUID(),
    levelId: prefix + '-0' + (i + 1),
    levelVersion: s.games[id].levelVersions[i],
    score: 100,
    maximum: 100,
    state: 'concluded',
    startedAt: s.startedAt,
    concludedAt: new Date().toISOString(),
    details,
  });
}
function eight() {
  const s = newSharedSession('Euclide');
  for (const id of Object.keys(s.games))
    for (let i = 0; i < 3; i++) if (i || id !== 'curve-architect') assert.ok(play(s, id, i));
  return s;
}
test('A partial grade uses nine slots, then the last tutorial freezes the final grade', () => {
  const s = eight();
  assert.equal(report(s).score100, 88.9);
  assert.equal(report(s, true).score100, 100);
  assert.equal(s.state, 'active');
  assert.ok(play(s, 'curve-architect', 0));
  assert.equal(s.state, 'completed');
  assert.equal(report(s).score100, 100);
  assert.equal(report(s).played, 9);
  assert.ok(!play(s, 'curve-architect', 0));
  validateCollectionSession(s);
});
test('Server recomputes grade, preserves prior revision and rejects rollback', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'grades-'));
  const server = createResultsServer({ resultsDirectory: dir });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  const post = (s) =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/results', {
      method: 'POST',
      headers: { Origin: 'http://127.0.0.1:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
    }).then((r) => r.status);
  const a = eight(),
    b = structuredClone(a);
  play(b, 'curve-architect', 0);
  assert.equal(await post(a), 200);
  assert.equal(await post({ ...b, result: { score100: 0 } }), 200);
  assert.equal(await post(b), 200);
  assert.equal(await post(a), 409);
  const grade = async (sub) =>
    JSON.parse(await readFile(join(dir, sub, a.sessionId + '.json'), 'utf8')).result.score100;
  assert.equal(await grade(''), 100);
  assert.equal(await grade('.previous'), 88.9);
});
