import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { levels } from '../web/hydro/levels.ts';
import { Flow, empty, points, fresh, cost, stroke, measure } from '../web/hydro/model.ts';
import { Engine } from '../bindings/typescript/engine.ts';
import { newSharedSession, recordSharedAttempt } from '../../../shared/session.ts';
import { validateSession } from '../../../tools/results/service.mjs';
const routes = JSON.parse(readFileSync(new URL('./hydro-routes.json', import.meta.url)));
const wasm = new URL('../../../apps/web/public/wasm/ruscello.js', import.meta.url);
function project(l, i) {
  const p = fresh(l),
    r = routes[i];
  p.opening = r.opening;
  p.delay = r.delay;
  for (const { path, r: size } of r.paths)
    for (let k = 1; k < path.length; k++) stroke(p, path[k - 1], path[k], size);
  for (const [a, b] of r.walls) stroke(p, a, b, 0, true);
  return p;
}
test('Hydro · tre guide, sei gruppi e costo geometrico', () => {
  assert.equal(levels.length, 33);
  for (let c = 0; c <= 6; c++) assert.equal(levels.filter((l) => l.chapter === c).length, c === 0 ? 3 : 5);
  levels.forEach((l, i) => {
    assert.equal(cost(l, project(l, i)), l.par);
    assert.equal(points(l, empty(l), 0).total, 0);
    assert.ok(l.targets.every((t) => t > l.tol));
    const s = { ...empty(l), stars: l.stars.map(() => true), litres: l.targets };
    assert.equal(points(l, s, l.par).total, 100);
    assert.ok(points(l, s, l.par * 2).total < 100);
    if (l.red.length) {
      s.wet[0] = true;
      assert.equal(points(l, s, l.par).total, 70);
    }
  });
});
test('Hydro · una goccia non basta per la stella', () => {
  const l = levels[0],
    s = empty(l),
    [x, y] = l.stars[0],
    p = [(x + 0.5) / 8, (y + 0.5) / 8];
  measure(l, Float32Array.from(p), s);
  assert.equal(s.stars[0], false);
  measure(l, Float32Array.from(Array(8).fill(p).flat()), s);
  assert.equal(s.stars[0], true);
});
test('Hydro · ricalcolo dei punti e verifica del bilancio sul servizio locale', () => {
  const game = newSharedSession('Fiume'),
    g = game.games.ruscello;
  const l = levels[0],
    details = { ...empty(l), tank: 15, litres: [85], stars: [true, true, true], used: l.par };
  recordSharedAttempt(game, 'ruscello', 0, {
    attemptId: crypto.randomUUID(),
    levelId: 'hydro-01',
    levelVersion: '2.0.0',
    maximum: 100,
    state: 'concluded',
    score: 100,
    startedAt: game.startedAt,
    concludedAt: game.startedAt,
    details,
  });
  assert.equal(validateSession(game).total, 100);
  g.attempts[0].details.tank = 20;
  assert.throws(() => validateSession(game), /Hydro/);
  g.attempts[0].details.tank = 15;
  g.attempts[0].details.stars[0] = false;
  assert.throws(() => validateSession(game), /Hydro/);
});
test(
  'Hydro · tutte le soluzioni sul motore WebAssembly',
  {
    skip:
      !existsSync(wasm) || !existsSync(new URL('./ruscello.wasm', wasm))
        ? 'Compila prima con npm run build:wasm'
        : false,
  },
  async () => {
    const e = await Engine.load(wasm.href);
    for (const [i, l] of levels.entries()) {
      const p = project(l, i),
        f = new Flow(e, l, p);
      while (!f.done) {
        f.advance();
        if (f.tick % 4 === 0)
          assert.equal(
            f.s.tank + f.s.channels + f.s.lost + f.s.litres.reduce((a, b) => a + b, 0),
            100,
            l.title,
          );
      }
      assert.equal(points(l, f.s, cost(l, p)).total, 100, l.title);
    }
  },
);
test('Hydro · il servizio accetta anche gli archivi storici di Ruscello', () => {
  const s = newSharedSession('Storico'),
    g = s.games.ruscello;
  Object.assign(g, {
    gameVersion: '0.4.0',
    scoringVersion: 'peak-retention-v1',
    levelVersions: Array(3).fill('1.2.0'),
  });
  recordSharedAttempt(s, 'ruscello', 0, {
    attemptId: crypto.randomUUID(),
    levelId: 'first-stream',
    levelVersion: '1.2.0',
    maximum: 100,
    state: 'concluded',
    score: 80,
    startedAt: s.startedAt,
    concludedAt: s.startedAt,
    details: { peakPondM2: 1, targetAreaM2: 1, collected: [true, false, false] },
  });
  assert.equal(validateSession(s).total, 80);
});
