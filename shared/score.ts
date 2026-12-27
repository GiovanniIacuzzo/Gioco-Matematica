import { gameMaximum } from './sprint.ts';
import { ids, type Cup } from './cup.ts';
import type { SharedSession } from './session.ts';
import { gameCatalog } from './catalog.ts';

export const normalized = (raw: number, maximum = 300) => Math.round((raw * 1000) / maximum) / 10;
export const printable = (n: number) => String(n).replace('.', ',');
export const grade = (raw: number) => printable(normalized(raw)) + ' / 100';

export function cupReport(c: Cup) {
  const games = ids(c).map((id) => {
    const h = c.rounds[id],
      raw = Math.round((h?.best ?? []).reduce<number>((sum, v) => sum + (v ?? 0), 0) * 100) / 100;
    return {
      id,
      title: gameCatalog.find((g) => g.id === id)!.title,
      score100: normalized(raw, gameMaximum),
      played: h?.end ? 1 : 0,
      raw,
    };
  });
  const played = games.reduce((n, g) => n + g.played, 0),
    count = games.length;
  return {
    score100: normalized(
      games.reduce((sum, g) => sum + g.raw, 0),
      count * gameMaximum,
    ),
    played,
    count,
    complete: played === count,
    games,
  };
}
export function report(s: SharedSession, practice = false) {
  if (s.cup) return cupReport(s.cup);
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
