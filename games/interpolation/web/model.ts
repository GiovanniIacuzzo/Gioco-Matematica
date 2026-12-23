import type { Method, Point } from './math.ts';
export interface Lane {
  start: Point;
  stars: Point[];
  goal: Point;
}
export interface Level {
  title: string;
  hint: string;
  chapter: number;
  methods: Method[];
  fixed: Point[];
  initial: Point[];
  par: number;
  lanes: Lane[];
  zones: Point[];
  walls: [number, number, number, number][];
  target?: [number, number, number];
}
export function target(l: Level, x: number) {
  const [a, b, c] = l.target!;
  return a + b * x - c / (1 + (x - 5) ** 2);
}
export function score(got: number, n: number, finish: boolean, used: number, par: number) {
  const stars = (60 * got) / n,
    goal = finish ? 15 : 0,
    efficiency = finish && got === n ? 25 / (1 + 0.25 * Math.max(0, used - par)) : 0;
  return { stars, goal, efficiency, total: Math.round((stars + goal + efficiency) * 100) / 100 };
}
export function distance([x, y]: Point, [a, b]: Point, [c, d]: Point) {
  const dx = c - a,
    dy = d - b,
    t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a - dx * t, y - b - dy * t);
}
