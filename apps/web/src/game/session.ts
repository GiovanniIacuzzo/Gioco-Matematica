import type { Domain, Rect } from '../../../../bindings/typescript/engine';

export interface Level {
  id: string;
  domain: Domain;
  terrain: Rect[];
  diggable: Rect;
  dam: Rect;
  initialWater: Rect;
  collectibles: {name: string; region: Rect}[];
  target: {region: Rect; areaM2: number};
  presentation: {title: string};
}

export const dt = 1 / 120;
export const timeLimit = 6;
export const stepLimit = 720;
export type Phase = 'planning' | 'running' | 'won' | 'lost';

export function eachCell([left, bottom, right, top]: Rect, visit: (x: number, y: number) => void) {
  for (let y = bottom; y < top; y++)
    for (let x = left; x < right; x++) visit(x, y);
}

export function metres(d: Domain, [x, y, right, top]: Rect): Rect {
  return [x * d.widthM / d.nx, y * d.heightM / d.ny,
    right * d.widthM / d.nx, top * d.heightM / d.ny];
}

export function outcome(step: number, amount: number, goal: number, collected: readonly boolean[]): Phase {
  if (amount >= goal && collected.length === 3 && collected.every(Boolean)) return 'won';
  return step >= stepLimit ? 'lost' : 'running';
}

export type Point = readonly [number, number];
export type Stroke = readonly [Point, Point];
export const shovelRadiusM = 0.32;

export function inside([left, bottom, right, top]: Rect, x: number, y: number) {
  return x >= left && x < right && y >= bottom && y < top;
}

export function digStroke(level: Level, [from, to]: Stroke, visit: (x: number, y: number) => void) {
  const {widthM, heightM, nx, ny} = level.domain;
  const hx = widthM / nx, hy = heightM / ny;
  const ax = from[0] * hx, ay = from[1] * hy;
  const dx = (to[0] - from[0]) * hx, dy = (to[1] - from[1]) * hy;
  const lengthSquared = dx * dx + dy * dy;
  const [left, bottom, right, top] = level.diggable;
  const xmin = Math.max(left, Math.floor(Math.min(from[0], to[0]) - shovelRadiusM / hx));
  const xmax = Math.min(right, Math.ceil(Math.max(from[0], to[0]) + shovelRadiusM / hx));
  const ymin = Math.max(bottom, Math.floor(Math.min(from[1], to[1]) - shovelRadiusM / hy));
  const ymax = Math.min(top, Math.ceil(Math.max(from[1], to[1]) + shovelRadiusM / hy));
  eachCell([xmin, ymin, xmax, ymax], (x, y) => {
    const rx = (x + .5) * hx - ax, ry = (y + .5) * hy - ay;
    const t = lengthSquared ? Math.max(0, Math.min(1, (rx * dx + ry * dy) / lengthSquared)) : 0;
    if ((rx - t * dx) ** 2 + (ry - t * dy) ** 2 <= shovelRadiusM ** 2 &&
        !level.terrain.some(rect => inside(rect, x, y))) visit(x, y);
  });
}
