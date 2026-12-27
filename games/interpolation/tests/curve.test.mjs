import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mod } from './search.mjs';
import { Flight } from '../web/physics.ts';
import { levels } from '../web/levels.ts';
import { score, target } from '../web/model.ts';
import { interpolate, distribute, sample } from '../web/math.ts';
import { matches, better, merge } from '../web/session.ts';
const routes = JSON.parse(readFileSync(new URL('./routes.json', import.meta.url)));
test('33 percorsi ed esempi da semplificare sul motore Marble', () => {
  assert.equal(levels.length, 33);
  for (const [i, l] of levels.entries()) {
    const { nodes, method } = routes[i];
    assert.ok(l.methods.includes(method));
    assert.equal(l.par, nodes.length);
    if (l.target) for (const [x, y] of nodes) assert.equal(y, target(l, x));
    for (const pts of l.chapter === 3 ? [nodes, l.initial] : [nodes]) {
      const flight = new Flight(mod, l, sample(l.fixed.concat(pts), method));
      try {
        while (flight.running) flight.step();
        assert.ok(
          flight.balls.every((b) => b.goal && b.seen.every(Boolean)),
          l.title,
        );
      } finally {
        flight.dispose();
      }
    }
  }
});
test('Interpolazione nei nodi, spline naturale, protezione delle ascisse', () => {
  const nodes = [
    [0, 0],
    [1, 1],
    [2, 0],
  ];
  for (const m of ['poly', 'line', 'spline']) {
    const f = interpolate(nodes, m);
    for (const [x, y] of nodes) assert.equal(f(x), y);
    assert.equal(f(0.5), m === 'line' ? 0.5 : m === 'spline' ? 0.6875 : 0.75);
    assert.throws(() =>
      interpolate(
        [
          [1, 2],
          [1, 1],
        ],
        m,
      ),
    );
  }
});
test('Runge e distribuzione dei nodi', () => {
  const f = (x) => 1 / (1 + (x - 5) ** 2);
  const err = (n, c) => {
    const p = interpolate(distribute(n, c, f), 'poly');
    return Math.max(...Array.from({ length: 501 }, (_, i) => Math.abs(p(i / 50) - f(i / 50))));
  };
  assert.ok(err(11, false) > err(7, false));
  assert.ok(err(11, true) < err(11, false));
});
test('Efficienza e classifica', () => {
  assert.equal(score(3, 3, true, 3, 3).total, 100);
  assert.equal(score(3, 3, true, 4, 3).total, 95);
  assert.equal(score(3, 3, false, 0, 3).total, 60);
  assert.equal(score(2, 3, true, 2, 3).total, 55);
  assert.ok(better({ points: 100, used: 1 }, { points: 100, used: 2 }));
  assert.deepEqual(matches('UNO'), matches('UNO'));
  assert.equal(new Set(matches('UNO')).size, 5);
  assert.throws(() => merge([], [{ points: 900 }]));
});

import {
  newSharedSession,
  recordSharedAttempt,
  readSharedSession,
  storageKey,
} from '../../../shared/session.ts';
import { validateSession } from '../../../tools/results/service.mjs';
test('I tutorial di Curve Architect entrano nel totale, con verifica dei punteggi', () => {
  const s = newSharedSession('Classe');
  for (let i = 0; i < 3; i++) {
    const stars = [2, 2, 3][i],
      used = [1, 1, 3][i];
    recordSharedAttempt(s, 'curve-architect', i, {
      attemptId: crypto.randomUUID(),
      levelId: 'curve-0' + (i + 1),
      levelVersion: '1.0.0',
      score: i === 2 ? 95 : 100,
      maximum: 100,
      state: 'concluded',
      startedAt: s.startedAt,
      concludedAt: s.startedAt,
      details: { collectedStars: stars, maximumStars: stars, goal: true, used },
    });
  }
  assert.equal(validateSession(s).total, 295);
  assert.equal(s.maximum, 900);
  assert.equal(s.games['curve-architect'].status, 'completed');
  s.games['curve-architect'].attempts[0].details.goal = false;
  assert.throws(() => validateSession(s), /score mismatch/);
});
test('Una sessione precedente resta leggibile, il passaggio a 900 riguarda solo quella attiva', (t) => {
  const old = newSharedSession('Gauss');
  delete old.games['curve-architect'];
  old.maximum = 600;
  const original = globalThis.window;
  t.after(() => {
    globalThis.window = original;
  });
  globalThis.window = { localStorage: { getItem: (k) => (k === storageKey ? JSON.stringify(old) : null) } };
  assert.equal(validateSession(old).maximum, 600);
  const active = readSharedSession();
  assert.equal(active.sessionId, old.sessionId);
  assert.equal(validateSession(active).maximum, 900);
  old.state = 'completed';
  old.finalizedAt = old.startedAt;
  assert.equal(validateSession(readSharedSession()).maximum, 600);
});

import {tournamentLevel} from '../web/finals.ts'
test('Every tournament lane gains a reachable checkpoint without increasing the node budget',()=>{
 for(const [i,l] of levels.entries()){
 if(i<3)continue
 const t=tournamentLevel(l)
 const {nodes,method}=routes[i]
 assert.equal(t.par,nodes.length)
 const f=new Flight(mod,t,sample(t.fixed.concat(nodes),method))
 try{while(f.running)f.step()
 f.balls.forEach((b,j)=>{
 assert.equal(b.seen.length,l.lanes[j].stars.length+1)
 assert.ok(b.goal&&b.seen.every(Boolean),l.title)
 })
 }finally{f.dispose()}
 }
})
