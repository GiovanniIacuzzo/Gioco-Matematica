import test from 'node:test';
import assert from 'node:assert/strict';
import { legal, play, position, uci, check } from '../web/engine.mjs';
import { puzzles, training, pointsFor } from '../web/puzzles.mjs';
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
    assert.equal(s.board.length, 64);
    assert.ok(!check(s, !s.side));
    for (const [i, move] of p.moves.entries()) {
      const moves = legal(s);
      if (p.mate) assert.deepEqual(i % 2 ? moves.map(uci) : winning(s, p.count - i / 2), [move], String(id));
      const m = moves.find((a) => uci(a) === move);
      assert.ok(m, move);
      if (!p.mate && i === p.moves.length - 1) assert.equal(s.board[m[1]].toLowerCase(), 'q');
      s = play(s, m);
      if (!p.mate && !i && p.count > 1) assert.ok(check(s));
    }
    if (p.mate) assert.ok(check(s) && !legal(s).length);
  }
});
test('Reserved positions, increasing difficulty, partial points', () => {
  assert.equal(pointsFor(2, 3), 67);
  for (const min of [5, 8, 10])
    for (let i = 0; i < 200; i++) {
      const ids = stages('TEST' + i, 'chess', min);
      assert.ok(ids.every((id) => id >= 3 && !training.includes(id)));
      assert.deepEqual(
        ids.map((id) => puzzles[id].count),
        min === 5 ? [1, 2, 3] : min === 8 ? [2, 2, 3] : [2, 3, 3],
      );
    }
});
