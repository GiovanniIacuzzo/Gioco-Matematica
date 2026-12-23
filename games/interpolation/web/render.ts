import { makeBoard } from '../../../shared/track/board.ts';
type Curve = { segments: [number, number, number, number][] };
import type { Point } from './math.ts';
import { type Level, target } from './model.ts';
import type { Flight } from './physics.ts';

export function coords(canvas: HTMLCanvasElement, e: PointerEvent | MouseEvent): Point {
  const r = canvas.getBoundingClientRect();
  const clamp = (n: number) => n < 0.06 ? 0 : n > 9.94 ? 10 : Math.round(n * 100) / 100;
  return [clamp(((e.clientX - r.left) * 10) / r.width), clamp(((r.bottom - e.clientY) * 10) / r.height)];
}
function curve(p: Point[]): Curve {
  return { segments: p.slice(1).map(([x, y], i) => [...p[i]!, x, y]) };
}
export function board(canvas: HTMLCanvasElement, refresh: () => void) {
  const paint = makeBoard(refresh);
  return (l: Level, path: Point[], old: Point[], nodes: Point[], selected: number, flight?: Flight) => {
    const first = l.lanes[0]!;
    paint(
      {
        group: -1,
        start: first.start,
        second: l.lanes[1]?.start,
        split: first.stars.length,
        stars: l.lanes.flatMap((a) => a.stars),
        hazards: l.walls,
        zones: l.zones.map((center) => ({ center, r: 0.32, travel: 0 })),
      },
      path.length ? [curve(path)] : [],
      old.length ? curve(old) : undefined,
      flight
        ? {
            ticks: flight.ticks,
            states: flight.balls.map(({ p: [x, y] }) => ({ x, y })),
            trails: flight.balls.map((b) => b.points),
            hit: flight.balls.flatMap((b) => b.seen),
          }
        : undefined,
      [],
    );
    const c = canvas.getContext('2d')!;
    c.save();
    c.setTransform(canvas.width / 10, 0, 0, -canvas.height / 10, 0, canvas.height);
    if (l.target) {
      c.beginPath();
      for (let j = 0; j <= 500; j++) c.lineTo(j / 50, target(l, j / 50));
      c.strokeStyle = '#008f72';
      c.lineWidth = 0.045;
      c.setLineDash([0.1, 0.09]);
      c.stroke();
      c.setLineDash([]);
    }
    function dot([x, y]: Point, r: number, fill: string, stroke: string) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = stroke;
      c.lineWidth = 0.037;
      c.stroke();
    }
    l.lanes.forEach(({ goal }, i) => {
      const color = i ? '#ad2765' : '#7342d5';
      dot(goal, 0.29, flight?.balls[i]?.goal ? '#cbf3e5' : 'transparent', color);
      dot(goal, 0.215, 'transparent', color);
    });
    for (const [x, y] of l.fixed) {
      c.beginPath();
      c.moveTo(x, y + 0.17);
      c.lineTo(x - 0.16, y - 0.12);
      c.lineTo(x + 0.16, y - 0.12);
      c.closePath();
      c.fillStyle = '#ce314f';
      c.fill();
      c.strokeStyle = '#89263c';
      c.lineWidth = 0.025;
      c.stroke();
    }
    nodes.forEach((p, i) => {
      if (selected === i) dot(p, 0.22, '#3983ed33', '#2455cf');
      dot(p, 0.128, '#3784ed', '#153f89');
    });
    c.restore();
  };
}
