import { MarbleEngine, type MarbleState } from './engine.ts';
import type { Curve } from './functions.ts';
import type { MarbleLevel } from './levels.ts';

export type Point = [number, number];
export type Gate = { center: Point; r: number; travel: number };
export interface Mission extends MarbleLevel {
  group: number;
  par: number;
  second?: Point;
  split?: number;
  ordered?: boolean;
  zones: Gate[];
  portal?: [Point, Point];
  spring?: Point;
}
export function gateAt(g: Gate, t: number): Point {
  return [g.center[0], g.center[1] + g.travel * Math.sin(t * 3)];
}
function swept(a: Point, b: Point, [x, y]: Point, r: number) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= r;
}
export const position = (s: MarbleState): Point => [s.x, s.y];
export function points(hit: boolean[], used: number, par: number) {
  const n = hit.length - 1,
    got = hit.slice(0, n).filter(Boolean).length;
  const goal = Math.floor((80 * got) / n);
  const efficiency = got === n ? Math.max(0, 15 - 5 * Math.max(0, used - par)) : 0;
  const bonus = hit[n] ? 5 : 0;
  return { goal, efficiency, bonus, total: goal + efficiency + bonus };
}
export function drawCode(code: string) {
  // One mission in each difficulty band. All teams with the same code play the same set.
  let seed = 2166136261;
  for (const ch of code.trim().toUpperCase()) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return [0, 10, 20].map((base) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return base + Math.floor((seed / 4294967296) * 10);
  });
}
export class Flight {
  readonly engines: MarbleEngine[] = [];
  states: MarbleState[] = [];
  trails: Point[][] = [];
  hit: boolean[] = [];
  stopped: string[] = [];
  used = false;
  ticks = 0;
  level!: Mission;
  static async create(level: Mission, curves: Curve[], url: string) {
    const flight = new Flight();
    flight.level = level;
    flight.hit = level.stars.map(() => false);
    try {
      for (const start of level.second ? [level.start, level.second] : [level.start]) {
        const engine = await MarbleEngine.create({ ...level, start }, curves, url);
        flight.engines.push(engine);
        flight.states.push(engine.state());
        flight.trails.push([start]);
        flight.stopped.push('');
      }
      return flight;
    } catch (e) {
      flight.dispose();
      throw e;
    }
  }
  get running() {
    return this.states.some((s, i) => s.running && !this.stopped[i]);
  }
  step() {
    const m = this.level;
    this.ticks++;
    for (const [i, engine] of this.engines.entries()) {
      const old = this.states[i]!;
      if (this.stopped[i] || !old.running) continue;
      const a = position(old),
        s = engine.step(1),
        b = position(s);
      this.states[i] = s;
      if (this.ticks % 4 === 0) this.trails[i]!.push(b);
      if (
        m.zones.some((g) => {
          const c = gateAt(g, old.time),
            d = gateAt(g, s.time);
          return swept([a[0] - c[0], a[1] - c[1]], [b[0] - d[0], b[1] - d[1]], [0, 0], g.r + 0.16);
        })
      ) {
        this.stopped[i] = 'Zona rossa';
        continue;
      }
      const first = i === 0 ? 0 : m.split!,
        end = i === 0 ? (m.split ?? m.stars.length) : m.stars.length;
      for (let j = first; j < end; j++) {
        if (this.hit[j]) continue;
        if (swept(a, b, m.stars[j]!, 0.36)) this.hit[j] = true;
        if (m.ordered && !this.hit[j]) break;
      }
      if (!this.used && s.running && m.portal && swept(a, b, m.portal[0], 0.39)) {
        this.states[i] = engine.relocate(...m.portal[1], s.vx, s.vy);
        this.trails[i]!.push([NaN, NaN], m.portal[1]);
        this.used = true;
      }
      if (!this.used && s.running && m.spring && swept(a, b, m.spring, 0.35)) {
        this.states[i] = engine.relocate(s.x, s.y, s.vx, 5.5);
        this.used = true;
      }
      if (this.ticks >= 240 * 18) this.stopped[i] = 'Tempo di volo esaurito';
    }
    if (this.hit.every(Boolean)) this.stopped.fill('Percorso completo');
  }
  dispose() {
    for (const e of this.engines) e.dispose();
    this.engines.length = 0;
  }
}
