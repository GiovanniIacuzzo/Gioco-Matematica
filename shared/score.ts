import type { SharedSession } from './session.ts';
import { gameCatalog } from './catalog.ts';

export const normalized = (raw: number, maximum = 300) => Math.round((raw * 1000) / maximum) / 10;
export const printable = (n: number) => String(n).replace('.', ',');
export const grade = (raw: number) => printable(normalized(raw)) + ' / 100';

export function report(s: SharedSession, practice = false) {
  const games = gameCatalog
    .filter((g) => s.games[g.id] && (!practice || g.image === 'marble'))
    .map((g) => {
      const p = s.games[g.id];
      return {
        id: g.id,
        title: g.title,
        score100: normalized(p.total),
        played: p.levelScores.filter((x) => x !== null).length,
        raw: p.total,
      };
    });
  const played = games.reduce((a, g) => a + g.played, 0),
    count = 3 * games.length;
  return {
    score100: normalized(
      games.reduce((a, g) => a + g.raw, 0),
      100 * count,
    ),
    played,
    count,
    complete: played === count,
    games,
  };
}
