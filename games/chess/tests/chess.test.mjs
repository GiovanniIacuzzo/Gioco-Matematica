import test from 'node:test';
import assert from 'node:assert/strict';
import { legal, play, position, uci, check } from '../web/engine.ts';
import { puzzles, training, puzzle, tutorial } from '../web/puzzles.ts';
import { slot, slots } from '../../../shared/chessSlots.ts';
import { pointsFor, restore, score, evaluate } from '../web/match.ts';
import { balance, refute } from '../web/engine.ts';
import { stages } from '../../../shared/cup.ts';

test('Initial position perft through depth three', () => {
  function count(s, d) {
    return d ? legal(s).reduce((a, m) => a + count(play(s, m), d - 1), 0) : 1;
  }
  const s = position('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w');
  assert.deepEqual(
    [1, 2, 3].map((d) => count(s, d)),
    [20, 400, 8902],
  );
});
// Only checking moves are allowed by the puzzle objective. Test every defence.
function winning(s, n) {
  return legal(s)
    .filter((m) => {
      const t = play(s, m);
      if (!check(t)) return false;
      const replies = legal(t);
      return !replies.length || (n > 1 && replies.every((r) => winning(play(t, r), n - 1).length));
    })
    .map(uci);
}
test('Every puzzle is legal, checking combinations are unique and forced', () => {
  for (const [id, p] of puzzles.entries()) {
    let s = position(p.fen);
    const base = balance(s, s.side),
      side = s.side;
    const count = (p.moves.length + 1) / 2;
    assert.equal(s.board.length, 64);
    assert.ok(!check(s, !s.side));
    for (const [i, move] of p.moves.entries()) {
      const moves = legal(s);
      if (p.kind === 'mate')
        assert.deepEqual(i % 2 ? moves.map(uci) : winning(s, count - i / 2), [move], String(id));
      const m = moves.find((a) => uci(a) === move);
      assert.ok(m, move);
      s = play(s, m);
      if (p.kind === 'material' && !i && count > 1) assert.ok(check(s));
    }
    if (p.kind === 'mate') assert.ok(check(s) && !legal(s).length);
    else assert.ok(balance(s, side) > base, p.id);
  }
});
test('Stable keys, six chapters, dedicated tournament positions and different finals', () => {
  const all = [...tutorial, ...training, ...Object.values(slots)];
  assert.equal(training.length, 30);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual([...all].sort(), puzzles.map((p) => p.id).sort());
  for (let i = 0; i < 200; i++) {
    const finals = new Set();
    for (const t of [5, 8, 10]) {
      const ids = stages('TEST' + i, 'chess', t).map(slot);
      assert.equal(new Set(ids).size, 5);
      assert.deepEqual(
        ids.map((id) => puzzle(id).kind),
        ['material','material','material',t===5?'material':'mate','mate'],
      );
      assert.equal(puzzle(ids[4]).moves.length, t === 5 ? 3 : 5);
      finals.add(ids[4]);
    }
    assert.equal(finals.size, 3);
  }
});
test('Penalty cap, partial credit and plan evaluation', () => {
  assert.equal(pointsFor(2, 3), 67);
  assert.equal(score(3, 5, 1), 62);
  assert.equal(score(5, 5, 25), 75);
  assert.equal(score(0, 5, 4), 0);
  const line = puzzle('final-31').moves;
  assert.deepEqual(evaluate(line, line), { complete: true, prefix: 5 });
  assert.deepEqual(evaluate([...line.slice(0, 4), 'e2e1q'], line), { complete: false, prefix: 4 });
});
test('Restore a live draft, penalties, drawings and selected slot. Reject malformed moves.', () => {
  const ids = stages('SFIDA', 'chess', 8).map(slot);
  const m = restore(ids, null, true);
  m.slot = 4;
  m.games[0].step = 2;
  m.games[0].errors = 2;
  m.games[1].marks.push({ from: 2, to: 36, color: 0 });
  m.games[4].draft = puzzle(ids[4]).moves.slice(0, 2);
  assert.deepEqual(restore(ids, JSON.stringify(m), true), m);
  m.games[4].draft.push('a1a1');
  assert.deepEqual(restore(ids, JSON.stringify(m), true), restore(ids, null, true));
});
test('Defensive analysis finds an escape after the wrong check', () => {
  const s = position(puzzle('final-20').fen);
  const t = play(
    s,
    legal(s).find((m) => uci(m) === 'a4a3'),
  );
  assert.equal(uci(refute(t, 1, true)), 'b2b1');
});
test('Sacrifices force acceptance. Material gains survive any immediate recapture.', () => {
  for (const p of puzzles.filter((p) => p.kind === 'material')) {
    let s = position(p.fen);
    const side = s.side,
      base = balance(s, side);
    for (const [i, m] of p.moves.entries()) {
      if (i === 1 && p.moves.length === 5) assert.deepEqual(legal(s).map(uci), [m], p.id);
      s = play(
        s,
        legal(s).find((x) => uci(x) === m),
      );
    }
    for (const reply of legal(s)) assert.ok(balance(play(s, reply), side) > base, p.id);
  }
});
test('The rehearsal accepts a saved draft in the last chapter, independently of tournament state', () => {
  const m = restore(training, null, false);
  const g = m.games.at(-1);
  g.draft = puzzle(g.id).moves.slice(0, 3);
  assert.deepEqual(restore(training, JSON.stringify(m), false), m);
});
