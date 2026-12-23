import type { CatalogGameId as Id } from './catalog.ts';
import { closeHeat, finished, recordHeat, startHeat } from './cup.ts';
import { type SharedSession, finalizeSharedSession, persistSharedSession } from './session.ts';

function commit(s: SharedSession) {
  if (finished(s.cup!)) finalizeSharedSession(s);
  else {
    s.revision++;
    s.saveState = 'pending';
  }
  void persistSharedSession(s);
}
export function beginRace(s: SharedSession, id: Id) {
  const last = Math.max(Date.parse(s.startedAt), ...Object.values(s.cup!.rounds).map((h) => h.end ?? 0));
  if (Date.now() < last) {
    window.alert(
      'L’orologio del dispositivo è indietro rispetto alla gara precedente. Controlla data e ora prima di iniziare.',
    );
    return;
  }
  const h = startHeat(s.cup!, id);
  commit(s);
  return h;
}
export function submitScore(s: SharedSession, id: Id, index: number, points: number) {
  if (recordHeat(s.cup!, id, index, points)) commit(s);
}
export function deliver(s: SharedSession, id: Id) {
  if (closeHeat(s.cup!, id)) commit(s);
}
