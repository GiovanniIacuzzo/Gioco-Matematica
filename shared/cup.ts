import { emptyScores, stageCount, stagePools, supportedMinutes } from './sprint.ts';
import { gameCatalog, type CatalogGameId as Id } from './catalog.ts';
import type { SharedSession } from './session.ts';
export type Heat = { start: number; end: number | null; best: (number | null)[] };
export type Cup = { code: string; minutes: number; practice: boolean; rounds: Partial<Record<Id, Heat>> };
export const ids = (c: Cup) =>
  gameCatalog.filter((g) => !c.practice || g.image === 'marble').map((g) => g.id);
export const running = (c: Cup) => ids(c).find((id) => c.rounds[id]?.end === null);
export const deadlineOf = (c: Cup, h: Heat) => h.start + c.minutes * 60000;
export const finished = (c: Cup) => ids(c).every((id) => !!c.rounds[id]?.end);
export function createCup(code: string, minutes: number, practice = false): Cup {
  code = code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{1,16}$/.test(code) || !supportedMinutes(minutes))
    throw Error('Scegli un codice di 1–16 lettere, cifre o trattini e una durata valida.');
  return { code, minutes, practice, rounds: {} };
}
// The default preserves the original two-argument API used by older tools.
export function stages(code: string, id: Id, minutes = 12) {
  let seed = 2166136261;
  for (const ch of id + '|' + code.trim().toUpperCase()) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return stagePools(minutes, id).map((pool) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return pool[Math.floor((seed / 4294967296) * pool.length)]! + (id === 'marble-star-challenge' ? 0 : 3);
  });
}
export function startHeat(c: Cup, id: Id, now = Date.now()) {
  if (!ids(c).includes(id) || running(c) || c.rounds[id])
    throw Error('Gara già registrata o altro torneo in corso.');
  const h: Heat = { start: now, end: null, best: emptyScores() };
  c.rounds[id] = h;
  return h;
}
export function recordHeat(c: Cup, id: Id, index: number, value: number, now = Date.now()) {
  const h = c.rounds[id];
  if (
    !h ||
    h.end !== null ||
    now < h.start ||
    now >= deadlineOf(c, h) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= stageCount ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  )
    return false;
  const v = Math.round(value * 100) / 100;
  if ((h.best[index] ?? -1) >= v) return false;
  h.best[index] = v;
  return true;
}
export function closeHeat(c: Cup, id: Id, now = Date.now()) {
  const h = c.rounds[id];
  if (!h || h.end !== null) return false;
  h.end = Math.max(h.start, Math.min(now, deadlineOf(c, h)));
  return true;
}
export function validCup(c: Cup): boolean {
  if (
    !c ||
    typeof c.code !== 'string' ||
    !/^[A-Z0-9-]{1,16}$/.test(c.code) ||
    !supportedMinutes(c.minutes) ||
    typeof c.practice !== 'boolean' ||
    !c.rounds ||
    Array.isArray(c.rounds) ||
    typeof c.rounds !== 'object'
  )
    return false;
  const rows = Object.values(c.rounds);
  if (
    !Object.keys(c.rounds).every((id) => ids(c).includes(id as Id)) ||
    !rows.every(
      (h) =>
        h &&
        Number.isSafeInteger(h.start) &&
        h.start > 0 &&
        h.start < 8640000000000000 - 1080000 &&
        (h.end === null || (Number.isSafeInteger(h.end) && h.end >= h.start && h.end <= deadlineOf(c, h))) &&
        Array.isArray(h.best) &&
        h.best.length === stageCount &&
        h.best.every(
          (v) =>
            v === null || (typeof v === 'number' && v >= 0 && v <= 100 && Math.round(v * 100) / 100 === v),
        ),
    )
  )
    return false;
  return rows
    .sort((a, b) => a.start - b.start || Number(a.end === null) - Number(b.end === null))
    .every((h, i) => !i || (rows[i - 1]!.end ?? Infinity) <= h.start);
}
export function advances(a: Cup, b: Cup) {
  if (a.code !== b.code || a.minutes !== b.minutes || a.practice !== b.practice) return false;
  return ids(a).every((id) => {
    const x = a.rounds[id],
      y = b.rounds[id];
    if (!x) return true;
    return (
      !!y &&
      x.start === y.start &&
      (x.end !== null
        ? x.end === y.end && JSON.stringify(x.best) === JSON.stringify(y.best)
        : x.best.every((v, i) => v === null || (y.best[i] ?? -1) >= v))
    );
  });
}
export type Official = Pick<
  SharedSession,
  'sessionId' | 'teamName' | 'state' | 'revision' | 'startedAt' | 'finalizedAt'
> & { schemaVersion: 3; gameId: 'tournament'; cup: Cup };
export function official(s: SharedSession | Official): Official {
  const { sessionId, teamName, state, revision, startedAt, finalizedAt } = s;
  const { code, minutes, practice, rounds } = s.cup!;
  const cup = createCup(code, minutes, practice);
  for (const id of ids(cup)) {
    const h = rounds[id];
    if (h) cup.rounds[id] = { start: h.start, end: h.end, best: [...h.best] };
  }
  return {
    schemaVersion: 3,
    gameId: 'tournament',
    sessionId,
    teamName,
    state,
    revision,
    startedAt,
    finalizedAt,
    cup,
  };
}
export function validOfficial(s: Official) {
  return (
    !!s &&
    s.schemaVersion === 3 &&
    s.gameId === 'tournament' &&
    typeof s.sessionId === 'string' &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s.sessionId) &&
    typeof s.teamName === 'string' &&
    !!s.teamName.trim() &&
    [...s.teamName].length <= 24 &&
    Number.isSafeInteger(s.revision) &&
    s.revision >= 1 &&
    validCup(s.cup) &&
    Number.isFinite(Date.parse(s.startedAt)) &&
    Object.values(s.cup.rounds).every((h) => h.start >= Date.parse(s.startedAt)) &&
    (s.state === 'active'
      ? s.finalizedAt === null && !finished(s.cup)
      : s.state === 'completed' &&
        !running(s.cup) &&
        Date.parse(s.finalizedAt!) >=
          Math.max(Date.parse(s.startedAt), ...Object.values(s.cup.rounds).map((h) => h.end!)))
  );
}
