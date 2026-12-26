// Orthogonal, diagonal and knight rays. Positions start without castling or en passant rights.
const straight = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const diagonal = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const steps = {
  R: straight,
  B: diagonal,
  Q: [...straight, ...diagonal],
  N: diagonal.flatMap(([x, y]) => [
    [x * 2, y],
    [x, y * 2],
  ]),
};
steps.K = steps.Q;
export const square = (i) => 'abcdefgh'[i % 8] + (8 - (i >> 3));
export const index = (s) => 'abcdefgh'.indexOf(s[0]) + 8 * (8 - Number(s[1]));
export const white = (p) => p === p.toUpperCase();
export function position(fen) {
  const [layout, turn] = fen.split(' ');
  return {
    board: [...layout.replaceAll('/', '').replace(/\d/g, (n) => '.'.repeat(+n))],
    side: turn === 'w',
    ep: -1,
  };
}
function* pseudo({ board, side, ep }, attacks = false) {
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (p === '.' || white(p) !== side) continue;
    const type = p.toUpperCase(),
      x = i % 8,
      y = i >> 3;
    if (type === 'P') {
      const d = side ? -8 : 8;
      for (const dx of [-1, 0, 1]) {
        if (x + dx < 0 || x + dx > 7) continue;
        const j = i + d + dx;
        if (attacks) {
          if (dx) yield [i, j];
          continue;
        }
        if (dx ? j !== ep && (board[j] === '.' || white(board[j]) === side) : board[j] !== '.') continue;
        if (j < 8 || j >= 56) for (const promo of 'qrbn') yield [i, j, promo];
        else yield [i, j];
        if (!dx && y === (side ? 6 : 1) && board[j + d] === '.') yield [i, j + d];
      }
    } else
      for (const [dx, dy] of steps[type]) {
        for (let a = x + dx, b = y + dy; a >= 0 && a < 8 && b >= 0 && b < 8; a += dx, b += dy) {
          const j = a + 8 * b;
          if (board[j] === '.' || white(board[j]) !== side) yield [i, j];
          if (board[j] !== '.' || type === 'N' || type === 'K') break;
        }
      }
  }
}
export function check(s, side = s.side) {
  const k = s.board.indexOf(side ? 'K' : 'k');
  for (const [, j] of pseudo({ ...s, side: !side }, true)) if (j === k) return true;
  return false;
}
export function play(s, [i, j, promo]) {
  const board = s.board.slice(),
    side = s.side,
    pawn = board[i].toUpperCase() === 'P';
  if (pawn && j === s.ep) board[j + (side ? 8 : -8)] = '.';
  board[j] = promo ? (side ? promo.toUpperCase() : promo) : board[i];
  board[i] = '.';
  return { board, side: !side, ep: pawn && Math.abs(j - i) === 16 ? (i + j) / 2 : -1 };
}
export const legal = (s) => Array.from(pseudo(s)).filter((m) => !check(play(s, m), s.side));
export const uci = ([i, j, p = '']) => square(i) + square(j) + p;
