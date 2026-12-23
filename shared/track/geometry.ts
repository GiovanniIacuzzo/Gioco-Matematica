export type Point = [number, number];
export type Gate = { center: Point; r: number; travel: number };
export function gateAt(g: Gate, t: number): Point {
  return [g.center[0], g.center[1] + g.travel * Math.sin(t * 3)];
}
