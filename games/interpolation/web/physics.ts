import type { Point } from './math.ts';
import { distance, type Level } from './model.ts';
interface Module {
  HEAPF64: Float64Array;
  HEAPU8: Uint8Array;
  _malloc(n: number): number;
  _free(p: number): void;
  _marble_create(...v: number[]): number;
  _marble_destroy(h: number): void;
  _marble_step(h: number, n: number): number;
  _marble_state(...v: number[]): number;
}
export async function physics(url: string): Promise<Module> {
  const file = await import(/* @vite-ignore */ url);
  return file.default({ locateFile: (name: string) => new URL(name, url).href });
}
type Ball = { p: Point; points: Point[]; seen: boolean[]; goal: boolean; stop: string; h: number };
export class Flight {
  balls: Ball[] = [];
  ticks = 0;
  private mod: Module;
  private level: Level;
  private buffer = 0;
  constructor(mod: Module, l: Level, path: Point[]) {
    this.mod = mod;
    this.level = l;
    const segments = path.slice(1).flatMap((b, i) => [...path[i]!, ...b]);
    const walls = l.walls.flat();
    const ptr = mod._malloc((segments.length + walls.length + 16) * 8);
    if (!ptr) throw Error('Memoria insufficiente.');
    this.buffer = ptr;
    try {
      mod.HEAPF64.set(segments, ptr / 8 + 16);
      mod.HEAPF64.set(walls, ptr / 8 + 16 + segments.length);
      for (const { start, stars } of l.lanes) {
        if (path.slice(1).some((b, i) => distance(start, path[i]!, b) < 0.32))
          throw Error('Lascia spazio sotto la pallina alla partenza.');
        const h = mod._marble_create(
          10,
          10,
          0.16,
          0,
          -9.81,
          0.5,
          0.04,
          1 / 240,
          ...start,
          ptr + 128,
          segments.length / 4,
          ptr,
          0,
          ptr + 128 + segments.length * 8,
          walls.length / 4,
        );
        if (!h) throw Error('Pista non accettata dal motore.');
        this.balls.push({
          p: start,
          points: [start],
          seen: stars.map(() => false),
          goal: false,
          stop: '',
          h,
        });
      }
    } catch (e) {
      this.dispose();
      throw e;
    }
  }
  get running() {
    return this.balls.some((b) => !b.stop);
  }
  step() {
    const m = this.mod,
      p = this.buffer;
    this.ticks++;
    this.balls.forEach((b, i) => {
      if (b.stop) return;
      if (
        m._marble_step(b.h, 1) < 0 ||
        m._marble_state(b.h, p, p + 8, p + 16, p + 24, p + 32, p + 40, p + 48, 0, 0) < 0
      )
        throw Error('Simulazione interrotta.');
      const old = b.p,
        lane = this.level.lanes[i]!;
      b.p = [m.HEAPF64[p / 8]!, m.HEAPF64[p / 8 + 1]!];
      if (this.ticks % 3 === 0) b.points.push(b.p);
      if (this.level.zones.some((c) => distance(c, old, b.p) <= 0.48)) {
        b.stop = 'Zona rossa';
        return;
      }
      lane.stars.forEach((s, j) => {
        if (distance(s, old, b.p) <= 0.36) b.seen[j] = true;
      });
      if (distance(lane.goal, old, b.p) <= 0.45) {
        b.goal = true;
        b.stop = 'Arrivo';
      } else if (!m.HEAPU8[p + 40] || this.ticks >= 3600)
        b.stop = m.HEAPU8[p + 48] ? 'Fuori pista' : 'Arresto';
    });
  }
  dispose() {
    for (const ball of this.balls)
      if (ball.h) {
        this.mod._marble_destroy(ball.h);
        ball.h = 0;
      }
    if (this.buffer) this.mod._free(this.buffer);
    this.buffer = 0;
  }
}
