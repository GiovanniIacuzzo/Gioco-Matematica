import { find, play, position, type Position } from './engine.ts';
import { puzzle } from './puzzles.ts';
export type Mark = { from: number; to: number; color: number };
export type Game = { id: string; step: number; errors: number; draft: string[]; marks: Mark[] };
export type Match = { slot: number; games: Game[] };
export const pointsFor = (step: number, count: number, errors = 0) =>
  Math.max(0, Math.round((100 * step) / count) - Math.min(25, 5 * errors));
export const score = (n: number, total: number, errors: number) =>
  pointsFor(Math.ceil(n / 2), Math.ceil(total / 2), errors);
export function planning(id: string, race: boolean, i: number) {
  return race ? i === 4 : id === 'train-27';
}
export function restore(ids: string[], raw: string | null, plan: boolean): Match {
  const fresh = { slot: 0, games: ids.map((id) => ({ id, step: 0, errors: 0, draft: [], marks: [] })) };
  try {
    if (!raw) return fresh;
    const m: Match = JSON.parse(raw);
    if (!Number.isInteger(m.slot) || !m.games[m.slot] || m.games.length !== ids.length) return fresh;
    for (const [i, g] of m.games.entries()) {
      if (g.id !== ids[i]) return fresh;
      const p = puzzle(g.id);
      if (
        !Number.isSafeInteger(g.errors) ||
        g.errors < 0 ||
        !Number.isInteger(g.step) ||
        g.step < 0 ||
        g.step > p.moves.length ||
        (g.step % 2 && g.step !== p.moves.length)
      )
        return fresh;
      if (
        !Array.isArray(g.marks) ||
        g.marks.length > 40 ||
        g.marks.some(
          (a) =>
            ![a.from, a.to, a.color].every(Number.isInteger) ||
            a.from < 0 ||
            a.from > 63 ||
            a.to < 0 ||
            a.to > 63 ||
            a.color < 0 ||
            a.color > 3,
        )
      )
        return fresh;
      if (planning(g.id, plan, i) && g.step && g.step !== p.moves.length) return fresh;
      if (
        !Array.isArray(g.draft) ||
        g.draft.length > p.moves.length ||
        (g.draft.length && (!planning(g.id, plan, i) || g.step))
      )
        return fresh;
      let s = position(p.fen);
      for (const code of g.draft) {
        const move = find(s, code);
        if (!move) return fresh;
        s = play(s, move);
      }
    }
    return m;
  } catch {
    return fresh;
  }
}
export function evaluate(line: string[], solution: string[]) {
  const bad = line.findIndex((v, i) => v !== solution[i]);
  const prefix = bad === -1 ? line.length : bad;
  return { prefix, complete: prefix === solution.length };
}
export function captures(s: Position, sequence: string[]) {
  const taken: string[] = [];
  for (const code of sequence) {
    const m = find(s, code)!;
    if (s.board[m[1]] !== '.') taken.push(s.board[m[1]]!);
    else if (m[1] === s.ep && s.board[m[0]]!.toLowerCase() === 'p') taken.push(s.side ? 'p' : 'P');
    s = play(s, m);
  }
  return taken;
}
