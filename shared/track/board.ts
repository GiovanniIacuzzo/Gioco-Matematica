import { gateAt, type Point, type Gate } from './geometry.ts';
type Curve = { segments: [number, number, number, number][] };
interface BoardLevel {
  start: Point;
  second?: Point;
  split?: number;
  hazards: [number, number, number, number][];
  zones: Gate[];
  portal?: [Point, Point];
  spring?: Point;
  stars: Point[];
  group: number;
  ordered?: boolean;
}
import { input, $ } from './view.ts';
export function makeBoard(refresh: () => void) {
  const canvas = $<HTMLCanvasElement>('marble-board'),
    ctx = canvas.getContext('2d')!;
  const curveEnds = (curve: Curve): Point[] => [
    [curve.segments[0]![0], curve.segments[0]![1]],
    [curve.segments.at(-1)![2], curve.segments.at(-1)![3]],
  ];
  function resize() {
    const r = canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    refresh();
  }
  new ResizeObserver(resize).observe(canvas);
  function watchScale() {
    matchMedia('(resolution: ' + devicePixelRatio + 'dppx)').addEventListener(
      'change',
      () => {
        resize();
        watchScale();
      },
      { once: true },
    );
  }
  watchScale();
  window.addEventListener('resize', resize);
  input('trace').onchange = refresh;
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect(),
      size = Math.min(r.width, r.height);
    const x = (10 * (e.clientX - r.left - (r.width - size) / 2)) / size,
      y = (10 * (r.bottom - e.clientY)) / size;
    $('coords').textContent = 'x ' + x.toFixed(2) + '   y ' + y.toFixed(2);
  };
  function dot([x, y]: Point, r: number, fill: string, stroke: string) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.032;
    ctx.stroke();
  }
  function text([x, y]: Point, label: string, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, -1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold .23px system-ui';
    ctx.fillStyle = color;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  return (
    m: BoardLevel,
    curves: Curve[],
    preview: Curve | undefined,
    flight:
      { ticks: number; states: { x: number; y: number }[]; trails: Point[][]; hit: boolean[] } | undefined,
    trail: Point[][],
  ) => {
    const r = canvas.getBoundingClientRect(),
      size = Math.min(r.width, r.height),
      ox = (r.width - size) / 2,
      oy = r.height - size;
    if (!size) return;
    ctx.setTransform(canvas.width / r.width, 0, 0, canvas.height / r.height, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, r.width, r.height);
    ctx.save();
    ctx.translate(ox, oy + size);
    ctx.scale(size / 10, -size / 10);
    ctx.beginPath();
    ctx.rect(0, 0, 10, 10);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 10, 10);
    ctx.lineWidth = 0.012;
    ctx.strokeStyle = '#e3eaf1';
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 10);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(10, i);
      ctx.stroke();
    }
    ctx.lineWidth = 0.035;
    ctx.strokeStyle = '#718096';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.lineWidth = 0.02;
    ctx.strokeStyle = '#cbd5df';
    ctx.strokeRect(0, 0, 10, 10);
    for (const [x1, y1, x2, y2] of m.hazards) {
      ctx.strokeStyle = '#d85a43';
      ctx.lineWidth = 0.22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = '#fff0e8';
      ctx.lineWidth = 0.025;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const time = flight?.ticks ? flight.ticks / 240 : 0;
    for (const z of m.zones) {
      const [x, y] = gateAt(z, time);
      if (z.travel) {
        ctx.strokeStyle = '#e07a87';
        ctx.lineWidth = 0.035;
        ctx.setLineDash([0.07, 0.06]);
        ctx.beginPath();
        ctx.moveTo(x, z.center[1] - z.travel);
        ctx.lineTo(x, z.center[1] + z.travel);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      dot([x, y], z.r, '#ffe0e4', '#ce314f');
      text([x, y], '×', '#b41e38');
    }
    m.portal?.forEach((p, i) => {
      dot(p, 0.27, '#f1e7ff', '#7342d5');
      text(p, i ? 'B' : 'A', '#6730d1');
    });
    if (m.spring) {
      dot(m.spring, 0.24, '#cdfcec', '#007463');
      text(m.spring, '↑', '#004a3f');
    }
    if (input('trace').checked)
      for (const [i, t] of (flight?.trails ?? trail).entries()) {
        ctx.beginPath();
        let start = true;
        for (const [x, y] of t) {
          if (!Number.isFinite(x)) {
            start = true;
            continue;
          }
          if (start) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          start = false;
        }
        ctx.lineWidth = 0.045;
        ctx.strokeStyle = i ? '#cc408588' : '#4675dc88';
        ctx.stroke();
      }
    const drawCurve = (c: Curve, color: string, dash: number[]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.1;
      ctx.lineCap = dash.length ? 'butt' : 'round';
      ctx.setLineDash(dash);
      ctx.beginPath();
      let lx = NaN,
        ly = NaN;
      for (const [x1, y1, x2, y2] of c.segments) {
        if (Math.hypot(lx - x1, ly - y1) > 1e-8 || !Number.isFinite(lx)) ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        lx = x2;
        ly = y2;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [x, y] of curveEnds(c)) {
        const joined = curves.some(
          (other) => other !== c && curveEnds(other).some(([ox, oy]) => Math.hypot(x - ox, y - oy) < 1e-8),
        );
        if (joined) continue;
        ctx.beginPath();
        ctx.arc(x, y, 0.09, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    };
    const patterns: number[][] = [[], [0.24, 0.13], [0.055, 0.12]];
    curves.forEach((c, i) => drawCurve(c, ['#e07800', '#008f72', '#bd477b'][i % 3]!, patterns[i % 3]!));
    if (preview) drawCurve(preview, '#7b8da3', [0.18, 0.1]);

    for (const [i, [x, y]] of m.stars.entries()) {
      const got = flight?.hit[i] ?? false,
        bonus = m.group >= 0 && i === m.stars.length - 1,
        other = i >= (m.split ?? Infinity);
      dot(
        [x, y],
        0.2,
        got ? '#cbf3e5' : bonus ? '#e4d7ff' : other ? '#ffd3e6' : '#f6c445',
        got ? '#1e9973' : bonus ? '#6842be' : other ? '#ad2765' : '#875b00',
      );
      if (got) text([x, y], '✓', '#075c4f');
      else {
        ctx.fillStyle = bonus ? '#673bbc' : other ? '#9b205d' : '#40320d';
        ctx.beginPath();
        const count = bonus ? 4 : 10;
        for (let v = 0; v < count; v++) {
          const angle = (v * 2 * Math.PI) / count,
            radius = bonus ? 0.13 : v % 2 ? 0.054 : 0.13;
          ctx.lineTo(x + radius * Math.sin(angle), y + radius * Math.cos(angle));
        }
        ctx.closePath();
        ctx.fill();
      }
      if (m.ordered)
        text([x, y + 0.37], String(i + 1 - (other ? m.split! : 0)), other ? '#9b205d' : '#243867');
    }
    const starts = m.second ? [m.start, m.second] : [m.start];
    for (const [i, [x, y]] of starts.entries()) {
      const ball = flight?.states[i] ?? { x, y };
      dot([ball.x, ball.y], 0.16, i ? '#e7458d' : '#3784ed', i ? '#94275b' : '#174a8b');
      dot([ball.x - 0.05, ball.y + 0.045], 0.043, '#fff', '#ffffff77');
    }
    const p = flight?.states[0] ?? { x: m.start[0], y: m.start[1] };
    ctx.restore();
    ctx.fillStyle = '#526174';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 1; i < 10; i++) ctx.fillText(String(i), ox + (size * i) / 10, oy + size - 15);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let i = 1; i < 10; i++) ctx.fillText(String(i), ox + 19, oy + size - (size * i) / 10);
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'right';
    ctx.fillText('x', ox + size - 7, oy + size - 7);
    ctx.textAlign = 'left';
    ctx.fillText('y', ox + 7, oy + 7);
    canvas.dataset.simTime = String(time);
    canvas.dataset.ballX = String(p.x);
    canvas.dataset.ballY = String(p.y);
  };
}
