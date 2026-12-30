import { validCup } from '../cup.ts';
import { gameCatalog } from '../catalog.ts';
import type { SharedSession, SharedAttempt } from './types.ts';
import { newSharedSession } from './create.ts';
export function parseSession(raw: string): SharedSession | undefined {
  try {
    const x = JSON.parse(raw);
    if (
      !x ||
      (x.cup && !validCup(x.cup)) ||
      x.schemaVersion !== 2 ||
      x.gameId !== 'collection' ||
      typeof x.sessionId !== 'string' ||
      typeof x.teamName !== 'string' ||
      !x.teamName.trim() ||
      [...x.teamName].length > 24 ||
      !['active', 'completed'].includes(x.state) ||
      !Number.isSafeInteger(x.revision) ||
      x.revision < 1 ||
      x.maximum !== (x.games?.['curve-architect'] ? 900 : 600) ||
      !Number.isInteger(x.total) ||
      !x.games
    )
      return undefined;
    if (x.maximum === 600 && x.state === 'active') {
      x.games['curve-architect'] = newSharedSession(x.teamName, x.sessionId).games['curve-architect'];
      x.maximum = 900;
      x.revision++;
      x.saveState = 'pending';
    }
    let total = 0;
    for (const { id } of gameCatalog) {
      if (x.maximum === 600 && id === 'curve-architect') continue;
      const g = x.games[id];
      if (
        !g ||
        !['not-started', 'in-progress', 'completed'].includes(g.status) ||
        !Array.isArray(g.levelVersions) ||
        g.levelVersions.length !== 3 ||
        !Array.isArray(g.attempts) ||
        !Array.isArray(g.selectedAttemptIds) ||
        g.selectedAttemptIds.length !== 3 ||
        !Array.isArray(g.levelScores) ||
        g.levelScores.length !== 3 ||
        !Number.isInteger(g.total)
      )
        return undefined;
      const scores = g.levelScores as (number | null)[];
      const sum = scores.reduce<number>((n, v) => n + (v ?? 0), 0);
      if (
        scores.some((v) => v !== null && (!Number.isInteger(v) || v < 0 || v > 100)) ||
        sum !== g.total ||
        (g.status === 'completed') !== scores.every((v) => v !== null)
      )
        return undefined;
      for (let i = 0; i < 3; i++) {
        const selected = g.selectedAttemptIds[i],
          score = g.levelScores[i];
        if (selected === null) {
          if (score !== null) return undefined;
          continue;
        }
        const a = g.attempts.find((row: SharedAttempt) => row.attemptId === selected);
        if (!a || a.state !== 'concluded' || a.score !== score) return undefined;
      }
      total += g.total;
    }
    if (
      total !== x.total ||
      (x.state === 'completed' && !x.finalizedAt) ||
      (x.state === 'active' && x.finalizedAt !== null)
    )
      return undefined;
    return x as SharedSession;
  } catch {
    return undefined;
  }
}
