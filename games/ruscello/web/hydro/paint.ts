import {
  N,
  basin,
  labels,
  soil,
  stone,
  wall,
  type Level,
  type Plan,
  type Flow,
  type Point,
} from './model.ts';
export function locate(c: HTMLCanvasElement, e: PointerEvent): Point {
  const r = c.getBoundingClientRect();
  return [
    Math.floor(((e.clientX - r.left) * N) / r.width),
    35 - Math.floor(((e.clientY - r.top) * N) / r.height),
  ];
}
const X = (x: number) => x * 24 + 12,
  Y = (y: number) => 852 - y * 24;
function noise(i: number) {
  return ((Math.imul(i + 233, 1597334677) >>> 0) % 997) / 997;
}
export function artist(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = 864;
  const c = canvas.getContext('2d')!;
  const layer = document.createElement('canvas');
  layer.width = layer.height = 864;
  const bg = layer.getContext('2d')!;
  function ground(l: Level, p: Plan) {
    const g = bg.createLinearGradient(0, 0, 0, 864);
    g.addColorStop(0, '#e3f7f9');
    g.addColorStop(0.7, '#cae9ec');
    g.addColorStop(1, '#a5cedc');
    bg.fillStyle = g;
    bg.fillRect(0, 0, 864, 864);
    for (let x = 1; x < 35; x++) {
      const b = basin(l, x);
      bg.fillStyle = b < 0 ? '#facdce' : ['#cff4ec', '#d4e7fd', '#e4ddfa'][b]!;
      bg.fillRect(x * 24, 672, 24, 168);
    }
    p.cells.forEach((v, i) => {
      if (!v) return;
      const x = i % N,
        y = Math.floor(i / N),
        a = x * 24,
        b = 840 - y * 24;
      if (v === soil) {
        bg.fillStyle = y > 23 ? '#c88051' : y > 15 ? '#b66b42' : '#a65a39';
        bg.fillRect(a, b, 24, 24);
        bg.fillStyle = 'rgba(255,235,180,' + noise(i) * 0.08 + ')';
        bg.fillRect(a, b, 24, 24);
        for (let j = 1; j <= 3; j++) {
          bg.fillStyle = j === 1 ? '#76392565' : '#f2ae766b';
          bg.beginPath();
          bg.ellipse(
            a + 3 + 18 * noise(i * 3 + j),
            b + 4 + 16 * noise(i * 7 + j),
            1 + noise(i + j) * 3,
            1.7,
            noise(i),
            0,
            7,
          );
          bg.fill();
        }
        if (p.cells[i + N] !== soil) {
          bg.fillStyle = '#387656';
          bg.fillRect(a, b, 24, 6);
          bg.fillStyle = '#77bf70';
          bg.fillRect(a, b - 2, 24, 5);
        }
        if (!p.cells[i - N]) {
          bg.fillStyle = '#6f3a2f';
          bg.fillRect(a, b + 19, 24, 5);
        }
      } else if (v === stone && y >= 29 && y < 36) {
        bg.fillStyle = y === 35 ? '#83c58a' : '#487a67';
        bg.fillRect(a, b, 24, 24);
        bg.fillStyle = noise(i) > 0.45 ? '#548c75' : '#396859';
        bg.beginPath();
        bg.arc(a + 12, b + 14, 11, 0, 7);
        bg.fill();
      } else {
        bg.fillStyle = v === wall ? '#693522' : '#354d60';
        bg.fillRect(a, b, 24, 24);
        bg.fillStyle = v === wall ? '#d9893e' : noise(i) > 0.5 ? '#698499' : '#5b758a';
        bg.beginPath();
        bg.roundRect(a + 1, b + 1, 22, 20, 5);
        bg.fill();
        bg.fillStyle = '#ffffff3d';
        bg.fillRect(a + 4, b + 3, 14, 3);
      }
    });
    for (const x of [3, 32]) {
      bg.fillStyle = '#f9cd72';
      bg.beginPath();
      bg.roundRect(X(x) - 22, 82, 44, 35, 3);
      bg.fill();
      bg.fillStyle = '#bc5437';
      bg.beginPath();
      bg.moveTo(X(x) - 30, 84);
      bg.lineTo(X(x), 55);
      bg.lineTo(X(x) + 30, 84);
      bg.fill();
      bg.fillStyle = '#3e5852';
      bg.fillRect(X(x) - 6, 96, 12, 21);
    }
  }
  function line(x: number, y: number, u: number, v: number, color: string, w: number) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function text(x: number, y: number, s: string, size = 21, color = '#fff') {
    c.font = 'bold ' + size + 'px system-ui';
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  }
  function badge(x: number, y: number, s: string, w: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x - w / 2, y - 18, w, 36, 13);
    c.fill();
    text(x, y, s, 19);
  }
  function gate(x: number, y: number, w: number) {
    c.fillStyle = '#293e57';
    c.fillRect(x, y, w, 21);
    c.fillStyle = '#fbac36';
    c.fillRect(x, y + 3, w, 13);
    for (let j = 6; j < w - 5; j += 18) line(x + j, y + 3, x + j + 6, y + 16, '#92501c', 5);
  }
  function draw(
    l: Level,
    p: Plan,
    f: Flow | undefined,
    grid: boolean,
    cursor?: Point,
    r = 0,
    previous?: Float32Array,
  ) {
    c.drawImage(layer, 0, 0);
    if (!f) {
      const water = c.createLinearGradient(0, 24, 0, 144);
      water.addColorStop(0, '#4bd9f9');
      water.addColorStop(1, '#1778de');
      c.fillStyle = water;
      c.fillRect(192, 24, 480, 120);
      for (let i = 0; i < 36; i++) {
        const a = 198 + noise(i) * 446,
          b = 32 + noise(i * 5) * 105;
        line(a, b, a + 20, b, '#c7ffff99', 3);
      }
      badge(432, 80, '100 L', 110, '#105999');
    } else {
      const m = f.pos;
      for (let j = 0; j < m.length; j += 2) dot(m[j]! * 192, 864 - m[j + 1]! * 192, 9, '#167dcf');
      for (let j = 0; j < m.length; j += 2) {
        const a = m[j]! * 192,
          b = 864 - m[j + 1]! * 192;
        dot(a, b, 7, '#37bcf5');
        if (j % 12 === 0) dot(a - 2, b - 3, 2, '#cffbff');
        if (previous && grid && j % 16 === 0) {
          const dx = (m[j]! - previous[j]!) * 192,
            dy = (previous[j + 1]! - m[j + 1]!) * 192,
            d = Math.hypot(dx, dy);
          if (d > 1) {
            const u = dx / d,
              v = dy / d;
            line(a, b, a + u * 18, b + v * 18, '#143c70', 2);
            for (const h of [-1, 1])
              line(a + u * 18, b + v * 18, a + u * 13 + h * v * 4, b + v * 13 - h * u * 4, '#143c70', 2);
          }
        }
      }
    }
    const left = Math.floor(18 - p.opening / 2) * 24;
    if (left > 192) {
      gate(192, 144, left - 192);
      gate(left + p.opening * 24, 144, 672 - left - p.opening * 24);
    }
    if (!f || f.tick <= f.opens) {
      gate(left, 144, p.opening * 24);
      text(432, 155, '▼', 18, '#fff');
    }
    if (f) {
      const a = f.e.movingBarriers();
      for (let i = 0; i < a.length; i += 4) gate(a[i + 2]! * 24, 864 - a[i + 1]! * 24 - 9, a[i + 3]! * 24);
    } else
      l.moving.forEach((g) => {
        line(
          g.left * 24,
          864 - g.row * 24,
          (g.left + g.width + g.travel) * 24,
          864 - g.row * 24,
          '#53677e77',
          4,
        );
        gate((g.left + g.phaseSteps) * 24, 864 - g.row * 24 - 9, g.width * 24);
      });
    if (grid) {
      for (let j = 1; j < 36; j++) {
        line(0, j * 24, 864, j * 24, '#233e6738', 1);
        line(j * 24, 0, j * 24, 864, '#233e6738', 1);
      }
    }
    l.red.forEach(([a, b], i) => {
      const x = X(a),
        y = Y(b);
      dot(x, y, 48, f?.s.wet[i] ? '#cb1f3bce' : '#ffb8b878');
      c.lineWidth = 4;
      c.strokeStyle = '#c92249';
      c.stroke();
      dot(x, y, 20, '#b81e41');
      text(x, y, '×', 30);
    });
    l.stars.forEach(([a, b], i) => {
      const x = X(a),
        y = Y(b),
        ok = f?.s.stars[i];
      dot(x, y, 31, '#ffec713d');
      dot(x, y, 23, ok ? '#007359' : '#7a431d');
      dot(x, y, 20, ok ? '#13a682' : '#fff3bb');
      if (ok) text(x, y, '✓', 26);
      else {
        c.beginPath();
        for (let j = 0; j < 10; j++) {
          const d = j % 2 ? 7 : 17;
          c.lineTo(x + d * Math.sin((j * Math.PI) / 5), y - d * Math.cos((j * Math.PI) / 5));
        }
        c.closePath();
        c.fillStyle = '#ffbe11';
        c.fill();
        c.strokeStyle = '#a55a04';
        c.lineWidth = 2;
        c.stroke();
      }
    });
    l.targets.forEach((t, i) => {
      const xs = Array.from({ length: 34 }, (_, j) => j + 1).filter((x) => basin(l, x) === i);
      badge(
        X((xs[0]! + xs.at(-1)!) / 2),
        785,
        labels[i] + ' · ' + (l.targets.length === 1 ? '≥' + (t - l.tol) : t) + ' L',
        118,
        ['#006a60', '#2155ac', '#633f9f'][i]!,
      );
    });
    if (l.drains) for (const x of [1 + l.drains / 2, 34 - l.drains / 2]) text(X(x), 756, '↓', 31, '#b0284a');
    if (cursor && !f) {
      dot(X(cursor[0]), Y(cursor[1]), r * 24 + 12, '#fffffe39');
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.stroke();
    }
  }
  return { ground, draw };
}
