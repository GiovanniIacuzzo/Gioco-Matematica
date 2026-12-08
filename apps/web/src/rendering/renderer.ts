import { beaver, collectible, forest, oval } from './artwork';
import type { Level } from '../game/session';
import type { Snapshot } from '../simulation/protocol';

const width = 1024;
const height = 576;

export function createRenderer(canvas: HTMLCanvasElement, level: Level) {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D indisponibile.');
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  c.scale(canvas.width / width, canvas.height / height);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const background = document.createElement('canvas');
  background.width = width;
  background.height = height;
  forest(background.getContext('2d')!, width, height);
  const {nx, ny} = level.domain;
  const sx = width / nx, sy = height / ny;
  const [dl, db, dr, dt] = level.diggable;
  const [gl, gb, gr, gt] = level.dam;
  const water = c.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, '#5cddcf');
  water.addColorStop(0.65, '#209ea7');
  water.addColorStop(1, '#176f80');

  return (snapshot?: Snapshot, cursor?: [number, number]) => {
    c.drawImage(background, 0, 0);
    if (!snapshot) return;
    const {soil, water: wet, phase} = snapshot;
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const i = y * nx + x;
        if (!soil[i]) continue;
        const px = x * sx, py = (ny - y - 1) * sy;
        const gate = gl <= x && x < gr && gb <= y && y < gt;
        const dig = dl <= x && x < dr && db <= y && y < dt;
        c.fillStyle = gate ? '#76503a' : dig ? '#d69d63' : ['#a76649', '#ab6d4c', '#aa6a47'][(x * 19 + y * 17) % 3]!;
        c.fillRect(px, py, sx, sy);
        if (gate) {
          c.fillStyle = '#c89057';
          c.fillRect(px + 2, py + 1, sx - 4, sy - 2);
        } else if (dig || (x + 3 * y) % 7 === 0) {
          oval(c, dig ? '#a66f47' : '#c2875d', px + 4 + x % 7, py + 5 + y % 6, 1.8, 1);
        }
        if (!dig && !gate && !soil[i + nx]) {
          c.fillStyle = '#597849';
          c.fillRect(px, py, sx, 4);
          if ((x + y) % 4 === 0) {
            oval(c, '#789b55', px + 6, py - 1, 2, 5, -.43);
            oval(c, '#a0ae63', px + 10, py - 2, 2, 4, .45);
          }
        }
      }
    }
    c.fillStyle = water;
    c.beginPath();
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        if (wet[y * nx + x]) c.rect(x * sx, (ny - y - 1) * sy, sx, sy);
    c.fill();
    c.save();
    c.clip();
    for (let y = 0; y < ny; y++) {
      let x = 0;
      const exposed = (col: number) => wet[y * nx + col] && !wet[(y+1) * nx + col] && !soil[(y+1) * nx + col];
      while (x < nx) {
        if (!exposed(x)) { x++; continue; }
        const start = x++;
        while (x < nx && exposed(x)) x++;
        const py = (ny - y - 1) * sy;
        const span = (x - start) * sx;
        const gloss = c.createLinearGradient(0, py, 0, py + sy);
        gloss.addColorStop(0, '#c9fff1d9');
        gloss.addColorStop(0.3, '#81f4d45c');
        gloss.addColorStop(1, '#81f4d400');
        c.fillStyle = gloss;
        c.fillRect(start * sx, py, span, sy);
        if (span >= sx * 2) {
          const motion = reduceMotion.matches ? 0 : Math.sin(snapshot.time * 2.6 + y * .21);
          const cx = start * sx + span * (.43 + motion * .13);
          oval(c, '#c7ffec80', cx, py + 7, span * .22, 1.2);
          oval(c, '#d7fff277', cx + span * .24, py + 11, span * .045, 1);
        }
      }
    }
    c.restore();

    const [, basinFloor, basinRight] = level.target.region;
    const alert = phase === 'won';
    const blink = !reduceMotion.matches && snapshot.time % 2.8 > 2.65;
    beaver(c, (basinRight - 1.6) * sx, (ny - basinFloor - 3) * sy, blink, alert);
    level.collectibles.forEach(({region: [left, , right, top]}, i) => {
      collectible(c, i, (left + right) * sx / 2, (ny - top) * sy - 7, !!snapshot.collected[i]);
    });
    if (cursor && phase === 'planning') {
      c.strokeStyle = '#fff3c9';
      c.lineWidth = 2;
      c.setLineDash([5, 4]);
      c.strokeRect((cursor[0] - 2) * sx, (ny - cursor[1] - 3) * sy, sx * 5, sy * 5);
      c.setLineDash([]);
    }
  };
}
