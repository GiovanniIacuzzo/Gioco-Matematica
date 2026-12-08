import type { Domain, MovingBarrier, Rect } from '../../../../bindings/typescript/engine';

export interface Level {
  id: string;
  levelVersion: string;
  domain: Domain;
  terrain: Rect[];
  diggable: Rect;
  dam: Rect;
  initialWater: Rect;
  collectibles: {name: string; region: Rect}[];
  target: {region: Rect; areaM2: number};
  presentation: {title: string; hint?: string};
  movingObstacles: MovingBarrier[];
}

export const dt = 1 / 120;
export type Phase = 'planning' | 'running' | 'won' | 'lost';

export function eachCell([left, bottom, right, top]: Rect, visit: (x: number, y: number) => void) {
  for (let y = bottom; y < top; y++)
    for (let x = left; x < right; x++) visit(x, y);
}

export function metres(d: Domain, [x, y, right, top]: Rect): Rect {
  return [x * d.widthM / d.nx, y * d.heightM / d.ny,
    right * d.widthM / d.nx, top * d.heightM / d.ny];
}

export function outcome(peak: number, goal: number, collected: readonly boolean[]) {
  return peak >= goal && collected.length === 3 && collected.every(Boolean) ? 'won' : 'lost';
}

export function score(peak: number, target: number, collected: readonly boolean[]) {
  const water = Math.floor(70 * Math.min(1, Math.max(0, peak / target)));
  const objects = 10 * collected.filter(Boolean).length;
  return {water, objects, total: water + objects};
}

export const quietRms = 0.045;
export const quietMax = 0.12;
export const quietSeconds = 1.25;

export class Attempt {
  phase: Phase = 'planning';
  completion?: 'manual' | 'quiet';
  collected = [false, false, false];
  pond = 0;
  peakPond = 0;
  quiet = 0;
  private editedAt = -Infinity;

  get quietReady() { return this.quiet >= quietSeconds; }

  terrainChanged(time: number) { this.editedAt = time; this.quiet = 0; }

  open() { if (this.phase === 'planning') this.phase = 'running'; }

  observe(time: number, pond: number, items: boolean[], rms: number, maximum: number, level: Level, deferQuiet = false) {
    if (this.phase !== 'running') return;
    this.pond = pond;
    this.peakPond = Math.max(this.peakPond, pond);
    this.collected = this.collected.map((got, i) => got || !!items[i]);
    this.quiet = !level.movingObstacles.length && time >= 2 && time - this.editedAt >= 0.6 && rms < quietRms && maximum < quietMax ? this.quiet + dt : 0;
    if (!deferQuiet && this.quietReady) this.finish(level, 'quiet');
  }

  finish(level: Level, reason: 'manual' | 'quiet' = 'manual') {
    if (this.phase !== 'running') return;
    this.phase = outcome(this.peakPond, level.target.areaM2, this.collected);
    this.completion = reason;
  }
}

export type Point = readonly [number, number];
export type Stroke = readonly [Point, Point];
export const shovelRadiusM = 0.32;
export const minimumShovelM = 0.20;

export function inside([left, bottom, right, top]: Rect, x: number, y: number) {
  return x >= left && x < right && y >= bottom && y < top;
}

export function digStroke(level: Level, [from, to]: Stroke, visit: (x: number, y: number) => void, radius = shovelRadiusM) {
  const {widthM, heightM, nx, ny} = level.domain;
  const hx = widthM / nx, hy = heightM / ny;
  if (!Number.isFinite(radius) || radius < minimumShovelM - 1e-10 || radius > shovelRadiusM + 1e-10) return;
  radius = Math.max(minimumShovelM, Math.min(shovelRadiusM, radius));
  const ax = from[0] * hx, ay = from[1] * hy;
  const dx = (to[0] - from[0]) * hx, dy = (to[1] - from[1]) * hy;
  const lengthSquared = dx * dx + dy * dy;
  const [left, bottom, right, top] = level.diggable;
  const xmin = Math.max(left, Math.floor(Math.min(from[0], to[0]) - radius / hx));
  const xmax = Math.min(right, Math.ceil(Math.max(from[0], to[0]) + radius / hx));
  const ymin = Math.max(bottom, Math.floor(Math.min(from[1], to[1]) - radius / hy));
  const ymax = Math.min(top, Math.ceil(Math.max(from[1], to[1]) + radius / hy));
  eachCell([xmin, ymin, xmax, ymax], (x, y) => {
    const rx = (x + .5) * hx - ax, ry = (y + .5) * hy - ay;
    const t = lengthSquared ? Math.max(0, Math.min(1, (rx * dx + ry * dy) / lengthSquared)) : 0;
    if ((rx - t * dx) ** 2 + (ry - t * dy) ** 2 <= radius ** 2 &&
        !level.terrain.some(rect => inside(rect, x, y))) visit(x, y);
  });
}
