import type { Engine, MovingBarrier } from '../../bindings/typescript/engine.ts';
export const N = 36,
  rate = 240,
  domain = { nx: N, ny: N, widthM: 4.5, heightM: 4.5 };
export type Point = [number, number];
export type Rect = [number, number, number, number];
export type Plan = { cells: Uint8Array; opening: number; delay: number };
export type Level = {
  chapter: number;
  title: string;
  hint: string;
  targets: number[];
  tol: number;
  par: number;
  rocks: Rect[];
  voids: Rect[];
  stars: Point[];
  red: Point[];
  seconds: number;
  moving: MovingBarrier[];
  drains: number;
};
export const labels = ['A', 'B', 'C'];
export const groups = [
  'Tutorial',
  'Scava e conquista',
  'Ogni goccia conta',
  'Dividi il flusso',
  'Ingegneri idraulici',
  'Contro il tempo',
  'Missioni impossibili',
];
export const soil = 1,
  stone = 2,
  wall = 3;
export const cell = (x: number, y: number) => y * N + x;
export function basin(l: Level, x: number) {
  if (x < 1 + l.drains || x >= 35 - l.drains) return -1;
  return l.targets.length === 1 ? 0 : l.targets.length === 2 ? Number(x >= 18) : x < 12 ? 0 : x < 24 ? 1 : 2;
}
export function terrain(l: Level) {
  const cells = new Uint8Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = y >= 10 && y < 29 ? soil : 0;
      if (l.voids.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)) v = 0;
      if (l.rocks.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h)) v = stone;
      if (
        !x ||
        !y ||
        x === 35 ||
        (y >= 29 && (x < 8 || x >= 28)) ||
        (y <= 7 && x > 1 && basin(l, x) !== basin(l, x - 1))
      )
        v = stone;
      cells[cell(x, y)] = v;
    }
  return cells;
}
export function fresh(l: Level): Plan {
  return { cells: terrain(l), opening: 20, delay: 0 };
}
export function cost(l: Level, p: Plan) {
  const base = terrain(l);
  return p.cells.reduce((s, x, i) => s + (base[i] === soil && x !== soil ? 1 : 0) + (x === wall ? 1 : 0), 0);
}
export function stroke(p: Plan, a: Point, b: Point, size: number, build = false) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
  for (let k = 0; k <= steps; k++) {
    const cx = Math.round(a[0] + (k * (b[0] - a[0])) / steps),
      cy = Math.round(a[1] + (k * (b[1] - a[1])) / steps);
    for (let y = Math.max(10, cy - size); y <= Math.min(28, cy + size); y++)
      for (let x = Math.max(1, cx - size); x <= Math.min(34, cx + size); x++) {
        if (Math.hypot(x - cx, y - cy) > size + 0.15) continue;
        const i = cell(x, y);
        if (p.cells[i] !== stone) p.cells[i] = build ? wall : 0;
      }
  }
}
export type Reading = {
  litres: number[];
  tank: number;
  channels: number;
  lost: number;
  stars: boolean[];
  wet: boolean[];
};
export function empty(l: Level): Reading {
  return {
    litres: l.targets.map(() => 0),
    tank: 100,
    channels: 0,
    lost: 0,
    stars: l.stars.map(() => false),
    wet: l.red.map(() => false),
  };
}
export function measure(l: Level, pos: Float32Array, s: Reading) {
  const count = l.stars.map(() => 0),
    danger = l.red.map(() => 0);
  s.litres.fill(0);
  s.channels = s.lost = s.tank = 0;
  for (let j = 0; j < pos.length; j += 2) {
    const x = pos[j]! * 8,
      y = pos[j + 1]! * 8;
    if (y >= 29) s.tank += 0.25;
    else if (y >= 8) s.channels += 0.25;
    else {
      const b = basin(l, x);
      if (b < 0) s.lost += 0.25;
      else s.litres[b] = s.litres[b]! + 0.25;
    }
    for (let k = 0; k < l.stars.length; k++) {
      const a = l.stars[k]!;
      if ((x - a[0] - 0.5) ** 2 + (y - a[1] - 0.5) ** 2 <= 2.25) count[k]!++;
    }
    for (let k = 0; k < l.red.length; k++) {
      const a = l.red[k]!;
      if ((x - a[0] - 0.5) ** 2 + (y - a[1] - 0.5) ** 2 <= 4) danger[k]!++;
    }
  }
  count.forEach((v, i) => {
    if (v >= 8) s.stars[i] = true;
  });
  danger.forEach((v, i) => {
    if (v > 0) s.wet[i] = true;
  });
}
export function points(l: Level, s: Reading, used: number, gradual = false) {
  const excess = l.targets.reduce(
    (v, t, i) =>
      v + Math.max(0, (l.targets.length === 1 ? t - s.litres[i]! : Math.abs(s.litres[i]! - t)) - l.tol),
    0,
  );
  const water = Math.max(
    0,
    Math.floor(50 * (1 - excess / (l.targets.reduce((a, b) => a + b, 0) - l.tol * l.targets.length))),
  );
  const stars = Math.floor((20 * s.stars.filter(Boolean).length) / s.stars.length);
  // Legacy sessions and scored tutorials retain their original rules.
  const precision = gradual ? water / 50 : Number(water === 50);
  const dry = !s.wet.some(Boolean);
  const safe = dry ? Math.round(10 * precision) : 0;
  const efficiency =
    dry && stars === 20 ? Math.floor(20 * precision * Math.min(1, l.par / Math.max(1, used))) : 0;
  return { water, stars, safe, efficiency, total: water + stars + safe + efficiency };
}
export class Flow {
  samples: { t: number; v: number[] }[] = [];
  e: Engine;
  l: Level;
  tick = 0;
  s: Reading;
  gate: Uint32Array;
  opens: number;
  pos: Float32Array;
  constructor(e: Engine, l: Level, p: Plan) {
    this.e = e;
    this.l = l;
    this.s = empty(l);
    this.samples.push({ t: 0, v: [...this.s.litres] });
    e.reset(domain, 1 / rate);
    p.cells.forEach((v, i) => {
      if (v) e.solid(i % N, Math.floor(i / N), true);
    });
    const gate = [];
    for (let x = 8; x < 28; x++) {
      if (x >= Math.floor(18 - p.opening / 2) && x < Math.floor(18 - p.opening / 2) + p.opening) {
        e.diggable(x, 29);
        gate.push(cell(x, 29));
      } else e.solid(x, 29, true);
    }
    this.gate = new Uint32Array(gate);
    this.opens = Math.round(rate * p.delay);
    e.seed([8, 30, 28, 35]);
    for (const barrier of l.moving) e.movingBarrier(barrier);
    this.pos = e.markers();
  }
  get done() {
    return this.tick >= Math.round(this.l.seconds * rate);
  }
  advance() {
    if (this.done) return;
    if (this.tick === this.opens) this.e.excavate(this.gate);
    this.e.step(1 / rate);
    this.tick++;
    if (this.tick % 4 === 0 || this.done) {
      this.pos = this.e.markers();
      measure(this.l, this.pos, this.s);
      if (this.tick % 12 === 0 || this.done)
        this.samples.push({ t: this.tick / rate, v: [...this.s.litres] });
    }
  }
}
