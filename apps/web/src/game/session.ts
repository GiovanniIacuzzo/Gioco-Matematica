export type SessionPhase = 'planning' | 'running' | 'won' | 'lost' | 'paused';
/** Data contract only. Start/run transitions require an available verified solver. */
export interface GameSession {
  levelId: string;
  phase: SessionPhase;
  collectedIds: ReadonlySet<string>;
}
