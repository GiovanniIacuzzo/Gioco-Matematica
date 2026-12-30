import type { Cup } from '../cup.ts';
import type { CatalogGameId } from '../catalog.ts';
export interface SharedAttempt {
  attemptId: string;
  levelId: string;
  levelVersion: string;
  score: number;
  maximum: 100;
  state: 'concluded' | 'abandoned' | 'numeric-error';
  startedAt: string;
  concludedAt: string;
  details: Record<string, unknown>;
}
export interface Participation {
  status: 'not-started' | 'in-progress' | 'completed';
  gameVersion: string;
  scoringVersion: string;
  levelVersions: string[];
  attempts: SharedAttempt[];
  selectedAttemptIds: (string | null)[];
  levelScores: (number | null)[];
  total: number;
  finalizedAt: string | null;
}
export interface SharedSession {
  cup?: Cup;
  schemaVersion: 2;
  gameId: 'collection';
  sessionId: string;
  teamName: string;
  codeRevision: string;
  state: 'active' | 'completed';
  startedAt: string;
  finalizedAt: string | null;
  revision: number;
  games: Record<CatalogGameId, Participation>;
  total: number;
  maximum: 600 | 900;
  saveState: 'pending' | 'saved';
}
