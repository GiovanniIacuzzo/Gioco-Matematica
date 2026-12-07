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

export function digBrush([left, bottom, right, top]: Rect, x: number, y: number): Rect {
  return [Math.max(left, x - 2), Math.max(bottom, y - 2),
    Math.min(right, x + 3), Math.min(top, y + 3)];
}
