import type { SharedSession, Participation } from './types.ts';
export function newSharedSession(teamName: string, id: string = crypto.randomUUID()): SharedSession {
  const make = (gameVersion: string, scoringVersion: string, levelVersions: string[]): Participation => ({
    status: 'not-started',
    gameVersion,
    scoringVersion,
    levelVersions,
    attempts: [],
    selectedAttemptIds: [null, null, null],
    levelScores: [null, null, null],
    total: 0,
    finalizedAt: null,
  });
  return {
    schemaVersion: 2,
    gameId: 'collection',
    sessionId: id,
    teamName,
    codeRevision: import.meta.env?.VITE_GAME_REVISION ?? 'working',
    state: 'active',
    startedAt: new Date().toISOString(),
    finalizedAt: null,
    revision: 1,
    games: {
      'curve-architect': make('1.0.0', 'nodes-v1', ['1.0.0', '1.0.0', '1.0.0']),
      chess: make('2.0.0', 'tactics-v1', ['1.0.0', '1.0.0', '1.0.0']),
      'marble-star-challenge': make('1.0.0', 'stars-proportional-v1', ['1.0.0', '1.0.0', '1.0.0']),
    },
    total: 0,
    maximum: 900,
    saveState: 'pending',
  };
}
