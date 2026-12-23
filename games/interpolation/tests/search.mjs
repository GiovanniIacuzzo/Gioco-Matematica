import { Flight, physics } from '../web/physics.ts';
import { sample } from '../web/math.ts';
export const mod = await physics(new URL('../../../apps/web/public/wasm/marble.js', import.meta.url).href);
export function trace(nodes, method = 'poly', starts = [[1, 9.3]], walls = []) {
  const f = new Flight(
    mod,
    { lanes: starts.map((start) => ({ start, stars: [], goal: [99, 99] })), zones: [], walls },
    sample(nodes, method),
  );
  while (f.running && f.ticks < 1700) f.step();
  f.dispose();
  return f.balls.map((b) => b.points);
}
