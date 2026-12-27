import { gameMaximum, supportedMinutes } from '../sprint.ts';
import { stages } from '../cup.ts';
export type Result = { points: number; used: number; complete: boolean };
export type RecordMap = Record<number, Result>;
export type Race = { code: string; minutes: number; until: number; results: RecordMap; list: number[] };
export type Team = { id: string; name: string; best: RecordMap; race?: Race };
export type Entry = { id: string; name: string; code: string; minutes: number; points: number; used: number };
export type Store = { team?: Team; ranking: Entry[]; archive: Team[] };
export function matches(code: string, minutes = 12) {
  return stages(code, 'curve-architect', minutes);
}
export function better(a: Result, b?: Result) {
  return !b || a.points > b.points || (a.points === b.points && a.used < b.used);
}
export function merge(entries: Entry[], data: unknown) {
  if (
    !Array.isArray(data) ||
    !data.every(
      (t) =>
        t &&
        typeof t.id === 'string' &&
        typeof t.name === 'string' &&
        t.name.length <= 24 &&
        typeof t.code === 'string' &&
        t.code.length <= 20 &&
        supportedMinutes(t.minutes) &&
        Number.isFinite(t.points) &&
        t.points >= 0 &&
        t.points <= gameMaximum &&
        Number.isInteger(t.used) &&
        t.used >= 0,
    )
  )
    throw Error('Classifica non valida');
  return Array.from(new Map([...data, ...entries].map((t) => [t.id, t])).values());
}
