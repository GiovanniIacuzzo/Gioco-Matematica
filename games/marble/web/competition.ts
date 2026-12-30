import {gameStore,scopedKey} from '../../../shared/session/profile.ts';
import { atlas } from './atlas.ts';
import { drawCode } from './mission.ts';
export interface Result {
  points: number;
  stars: number;
  bonus: number;
  efficiency: number;
  mission: string;
  time: number;
  curves: unknown[];
}
export interface Round {
  owner?: string;
  id: string;
  name: string;
  code: string;
  minutes: number;
  start: number;
  end: number | null;
  stages: number[];
  best: Record<number, Result>;
  tries: number;
  index: number;
}
export function tournament(name: string, code: string, minutes: number): Round {
  return {
    id: crypto.randomUUID(),
    name,
    code,
    minutes,
    start: Date.now(),
    end: null,
    stages: drawCode(code, minutes),
    best: {},
    tries: 0,
    index: 0,
  };
}
export function total(best: Record<number, Result>) {
  return Object.values(best).reduce((sum, r) => sum + r.points, 0);
}
export function rank(rows: Round[]) {
  return rows
    .filter((r) => r.end !== null)
    .sort((a, b) => total(b.best) - total(a.best) || a.end! - a.start - (b.end! - b.start));
}
export function saveBest(best: Record<number, Result>, n: number, attempt: Result) {
  if (!best[n] || best[n]!.points < attempt.points) best[n] = attempt;
}
const key = 'marble:arena:3';
interface Book {
  rounds: Round[];
  records: Record<string, Record<number, Result>>;
}
export function restore(): Book {
  try {
    const raw = JSON.parse(gameStore().getItem(scopedKey(key)) ?? 'null');
    if (raw && Array.isArray(raw.rounds) && raw.records) return raw;
  } catch {
    /* Memory only if local storage is unavailable. */
  }
  return { rounds: [], records: {} };
}
export function save(book: Book) {
  try {
    gameStore().setItem(scopedKey(key), JSON.stringify(book));
    return true;
  } catch {
    return false;
  }
}
export function download(data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'Marble-' + new Date().toISOString().replaceAll(':', '-') + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// One additional star per tournament mission. The diamond is scored separately.
function starScores(index:number){
 const count = atlas[index]!.stars.length
 return Array.from({length:count+1},(_,n)=>Math.floor(80*n/count))
}
// Import only closed rounds for the same event, ignoring totals supplied by the file.
export function readStandings(raw: string, code: string, minutes: number, ids: string[]): Round[] {
  const data = JSON.parse(raw);
  if (
    data?.version !== 2 ||
    !Array.isArray(data.standings) ||
    !data.standings.length ||
    data.standings.length > 500
  )
    throw Error('Scegli una classifica esportata a gara conclusa.');
  const stages = drawCode(code, minutes);
  return data.standings.map((row: Round) => {
    if (row.code !== code || row.minutes !== minutes || JSON.stringify(row.stages) !== JSON.stringify(stages))
      throw Error('Codice, prove o durata diversi da questa gara.');
    if (
      typeof row.name !== 'string' ||
      row.name.length > 24 ||
      typeof row.id !== 'string' ||
      row.id.length !== 36 ||
      !Number.isSafeInteger(row.start) ||
      !Number.isSafeInteger(row.end) ||
      !row.end ||
      row.end < row.start ||
      row.end - row.start > minutes * 60000 ||
      !Number.isSafeInteger(row.tries) ||
      row.tries < 0
    )
      throw Error('Dati della squadra non validi.');
    const best: Record<number, Result> = {};
    for (const [k, v] of Object.entries(row.best)) {
      const n = Number(k);
      if (
        !stages.includes(n) ||
        String(n) !== k ||
        v.mission !== ids[n] ||
        ![0, 5].includes(v.bonus) ||
        ![0, 5, 10, 15].includes(v.efficiency) ||
        !starScores(n).includes(v.stars) ||
        (v.stars !== 80 && v.efficiency !== 0) ||
        v.points !== v.stars + v.bonus + v.efficiency ||
        !Array.isArray(v.curves)
      )
        throw Error('Punteggio o prova non validi.');
      best[n] = v;
    }
    return {
      id: row.id,
      name: row.name,
      minutes,
      code,
      start: row.start,
      end: row.end,
      tries: row.tries,
      stages,
      index: 0,
      best,
    };
  });
}
