import {chessPools} from './chessSlots.ts'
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
type Pools = Record<CatalogGameId, [number[], number[], number[]]>;
const pools: Record<5 | 8 | 10, Pools> = {
  5: {
    'marble-star-challenge': [[0, 1, 2], [10, 11, 12], [5, 6, 7]],
    'curve-architect': [[5, 6, 7, 8], [0, 1], [15, 16, 17]],
    chess: chessPools(['cup-take','cup-pin'],['cup-double','cup-discovery'],['final-18','final-19','final-20','final-21','final-22']),
  },
  8: {
    'marble-star-challenge': [[10, 11, 12, 13, 14], [5, 6, 7, 8, 9], [15, 16, 17, 18, 19]],
    'curve-architect': [[5, 6, 7, 8, 9], [15, 16, 17, 18], [25, 26, 27, 28]],
    chess: chessPools(['cup-fork','cup-pawn','cup-diagonal'],['cup-remove','cup-deflect'],['final-28','final-30','final-32']),
  },
  10: {
    'marble-star-challenge': [[5, 6, 7, 8, 9], [15, 16, 17, 18, 19], [25, 26, 27, 28, 29]],
    'curve-architect': [[2, 3, 4], [20, 21, 22, 23, 24], [25, 26, 27, 28, 29]],
    chess: chessPools(['cup-diagonal','cup-discovery'],['cup-lure','cup-sac','cup-offer'],['final-29','final-31']),
  },
};
export function stagePools(minutes: number, id: CatalogGameId) {
  if (minutes === 5 || minutes === 8 || minutes === 10) return pools[minutes][id];
  return [[5,6,7,8,9], [15,16,17,18,19], [25,26,27,28,29]];
}
export function formatTime(s: number) {
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
export function pace(minutes: number) {
  const total = minutes * 60;
  return [total / 4, total / 3, total * 5 / 12];
}
export function briefing(minutes: number) {
  return 'Tre prove, un solo timer. Tempi suggeriti in ordine di prova (minuti e secondi) ' +
    pace(minutes).map(formatTime).join(' · ') +
    '. Potete cambiare prova e riprovare. Conta il miglior risultato di ciascuna prova conclusa in tempo.';
}
export function progressLine(best: (number | null)[], pos: number) {
  const value = best[pos];
  const sum = best.reduce<number>((s, v) => s + (v ?? 0), 0);
  return 'P' + (pos + 1) + '/3 · Record ' + (value == null ? '—' : value) +
    ' · ' + Number(sum.toFixed(2)) + '/300';
}
export function deliveryPrompt(best: (number | null)[]) {
  const missing = best.flatMap((v, i) => v === null ? [i + 1] : []);
  return (missing.length ? 'Prove senza risultato (' + missing.join(', ') + '). Valgono zero. ' : '') +
    'Consegni definitivamente la gara?';
}
export function updateClock(timer: HTMLElement, seconds: number, minutes: number) {
  const time = formatTime(seconds);
  if (timer.textContent === time && timer.dataset.phase) return;
  timer.textContent = time;
  timer.dataset.phase = seconds <= 30 ? 'final' : seconds <= 60 ? 'warning' : 'active';
  timer.setAttribute('role', 'timer');
  timer.title = 'Tempo rimasto per tutte e tre le prove';
  timer.parentElement?.style.setProperty('--time-left', (100 * seconds / (minutes * 60)) + '%');
  const dialogClock = timer.ownerDocument?.getElementById('race-clock');
  if (dialogClock) dialogClock.textContent = time;
}
