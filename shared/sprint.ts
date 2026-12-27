import { chessPools } from './chessSlots.ts';
import type { CatalogGameId } from './catalog.ts';

export const durations = [5, 8, 10] as const;
export const defaultMinutes = 8;
export function isSprint(minutes: number) {
  return durations.some((n) => n === minutes);
}
export function supportedMinutes(minutes: number) {
  return isSprint(minutes) || [6, 12, 18].includes(minutes);
}

// Zero-based challenge numbers, excluding each game's three tutorials.
// Keep these pools stable so a restored result reopens the same challenges.
export const stageCount = 5;
export const gameMaximum = stageCount * 100;
export const emptyScores = () => Array<number | null>(stageCount).fill(null);
type Pools = Record<CatalogGameId, [number[], number[], number[], number[], number[]]>;
const pools: Record<5 | 8 | 10, Pools> = {
  5: {
    'marble-star-challenge': [
      [2, 3, 4],
      [10, 11, 12],
      [5, 6, 7],
      [15, 16],
      [20, 21, 22],
    ],
    'curve-architect': [
      [6, 7, 8],
      [0, 1],
      [2, 3, 4],
      [15, 16],
      [25, 26, 27],
    ],
    chess: chessPools(
      ['cup-pin', 'cup-take'],
      ['cup-pawn', 'cup-fork'],
      ['cup-double', 'cup-discovery'],
      ['cup-remove', 'cup-deflect'],
      ['final-18', 'final-19', 'final-20', 'final-21', 'final-22'],
    ),
  },
  8: {
    'marble-star-challenge': [
      [11, 12, 13, 14],
      [6, 7, 8, 9],
      [15, 16, 17, 18],
      [20, 21, 22, 23],
      [25, 26, 27, 28],
    ],
    'curve-architect': [
      [7, 8, 9],
      [2, 3, 4],
      [15, 16, 17],
      [20, 23],
      [27, 28],
    ],
    chess: chessPools(
      ['cup-fork', 'cup-pawn'],
      ['cup-diagonal', 'cup-discovery'],
      ['cup-remove', 'cup-deflect'],
      ['final-18', 'final-19', 'final-21'],
      ['final-28', 'final-30', 'final-32'],
    ),
  },
  10: {
    'marble-star-challenge': [
      [13, 14],
      [8, 9],
      [18, 19],
      [22, 23, 24],
      [28, 29],
    ],
    'curve-architect': [
      [3, 4],
      [9, 25, 26],
      [17, 18, 19],
      [21, 22, 24],
      [28, 29],
    ],
    chess: chessPools(
      ['cup-diagonal', 'cup-discovery'],
      ['cup-remove', 'cup-deflect'],
      ['cup-lure', 'cup-offer', 'cup-sac'],
      ['final-20', 'final-22'],
      ['final-29', 'final-31'],
    ),
  },
};
export function stagePools(minutes: number, id: CatalogGameId) {
  return pools[minutes === 5 || minutes === 10 ? minutes : 8][id];
}
export function formatTime(s: number) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
export function pace(minutes: number) {
  const total = minutes * 60;
  const cuts = [0, 12, 28, 48, 72, 100].map((n) => Math.round((n * total) / 100));
  return cuts.slice(1).map((t, i) => t - cuts[i]!);
}
export function briefing(minutes: number) {
  return (
    'Cinque prove, un solo timer. Tempi suggeriti in ordine di prova (minuti e secondi) ' +
    pace(minutes).map(formatTime).join(' · ') +
    '. Potete cambiare prova e riprovare. Conta il miglior risultato di ciascuna prova conclusa in tempo.'
  );
}
export function progressLine(best: (number | null)[], pos: number) {
  const value = best[pos];
  const sum = best.reduce<number>((s, v) => s + (v ?? 0), 0);
  return (
    'P' +
    (pos + 1) +
    '/' +
    best.length +
    ' · Record ' +
    (value == null ? '—' : value) +
    ' · ' +
    Number(sum.toFixed(2)) +
    '/' +
    best.length * 100
  );
}
export function deliveryPrompt(best: (number | null)[]) {
  const missing = best.flatMap((v, i) => (v === null ? [i + 1] : []));
  return (
    (missing.length ? 'Prove senza risultato (' + missing.join(', ') + '). Valgono zero. ' : '') +
    'Consegni definitivamente la gara?'
  );
}
export function updateClock(timer: HTMLElement, seconds: number, minutes: number) {
  const time = formatTime(seconds);
  if (timer.textContent === time && timer.dataset.phase) return;
  timer.textContent = time;
  timer.dataset.phase = seconds <= 30 ? 'final' : seconds <= 60 ? 'warning' : 'active';
  timer.setAttribute('role', 'timer');
  timer.title = 'Tempo rimasto per tutte e cinque le prove';
  timer.parentElement?.style.setProperty('--time-left', (100 * seconds) / (minutes * 60) + '%');
  const dialogClock = timer.ownerDocument?.getElementById('race-clock');
  if (dialogClock) dialogClock.textContent = time;
}
