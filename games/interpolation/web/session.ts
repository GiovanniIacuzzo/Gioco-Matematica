export type Result = { points: number; used: number; complete: boolean };
export type RecordMap = Record<number, Result>;
export type Race = { code: string; minutes: number; until: number; results: RecordMap; list: number[] };
export type Team = { id: string; name: string; best: RecordMap; race?: Race };
export type Entry = { id: string; name: string; code: string; minutes: number; points: number; used: number };
export type Store = { team?: Team; ranking: Entry[]; archive: Team[] };
export function matches(code: string) {
  let s = 2166136261;
  for (const c of code) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return [3, 13, 23].map((n) => {
    s = Math.imul(s, 1664525) + 1013904223;
    return n + ((s >>> 0) % 10);
  });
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
        [6, 12, 18].includes(t.minutes) &&
        Number.isFinite(t.points) &&
        t.points >= 0 &&
        t.points <= 300 &&
        Number.isInteger(t.used) &&
        t.used >= 0,
    )
  )
    throw Error('Classifica non valida');
  return Array.from(new Map([...data, ...entries].map((t) => [t.id, t])).values());
}
