import type { Level } from '../game/session';
import type { Snapshot } from '../simulation/protocol';

const width = 1024;
const height = 576;

function oval(c: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}

function forest(c: CanvasRenderingContext2D) {
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#bdddd0');
  sky.addColorStop(1, '#f7e5b7');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  oval(c, '#f9edc3', 775, 97, 46, 46);
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = ['#9bbcaf', '#7da79a', '#527f70'][layer]!;
    c.beginPath();
    c.moveTo(0, height);
    for (let x = 0; x <= width; x += 16)
      c.lineTo(x, 230 + layer * 72 + Math.sin(x / 132 + layer) * 55 + Math.cos(x / 61) * 12);
    c.lineTo(width, height);
    c.fill();
    for (let i = 0; i < 22; i++) {
      const x = 7 + i * 48 + (i * 13 + layer * 19) % 25;
      const bottom = 300 + layer * 74 + Math.sin(x / 132 + layer) * 46;
      const top = bottom - 65 - (i * 23) % 92;
      c.beginPath();
      c.moveTo(x, top);
      for (let j = 0; j < 3; j++) {
        c.lineTo(x + 13 + j * 7, top + (bottom - top) * (.44 + .21 * j));
        c.lineTo(x + 7, top + (bottom - top) * (.43 + .21 * j));
      }
      c.lineTo(x + 4, bottom);
      c.lineTo(x - 4, bottom);
      c.lineTo(x - 31, top + (bottom - top) * .86);
      c.lineTo(x - 11, top + (bottom - top) * .67);
      c.lineTo(x - 23, top + (bottom - top) * .66);
      c.lineTo(x - 7, top + (bottom - top) * .45);
      c.lineTo(x - 16, top + (bottom - top) * .45);
      c.fill();
    }
  }
}

function beaver(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save();
  c.translate(x, y);
  oval(c, '#4e382f', 32, -11, 34, 11, -.22);
  for (let i = 0; i < 4; i++) oval(c, '#715044', 27 + 7*i, -14, 1, 7, -.4);
  oval(c, '#643d2a', 5, -26, 33, 29, -.17);
  oval(c, '#b36e44', 4, -27, 28, 24, -.17);
  oval(c, '#693e2a', -16, -58, 9, 10);
  oval(c, '#d58a60', -16, -58, 5, 6);
  oval(c, '#985837', -24, -40, 22, 21, .1);
  oval(c, '#edbc83', -33, -32, 13, 9);
  oval(c, '#302722', -43, -36, 6, 4);
  oval(c, '#251f1b', -29, -46, 3.2, 4);
  oval(c, '#fff3d4', -30, -47, 1, 1);
  c.fillStyle = '#fff3d4';
  c.fillRect(-39, -28, 8, 8);
  c.fillStyle = '#aa7852';
  c.fillRect(-36, -28, 1, 8);
  oval(c, '#70442e', -12, -9, 12, 6);
  c.restore();
}

function collectible(c: CanvasRenderingContext2D, index: number, x: number, y: number, collected: boolean) {
  oval(c, collected ? '#d3ec9f' : '#fff1be', x, y, 16, 16);
  if (collected) {
    c.strokeStyle = '#265745';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 6, y);
    c.lineTo(x - 1, y + 5);
    c.lineTo(x + 7, y - 5);
    c.stroke();
  } else if (index === 0) {
    oval(c, '#b97743', x, y + 3, 6, 8);
    oval(c, '#72472d', x, y - 3, 8, 4);
  } else if (index === 1) {
    oval(c, '#538443', x, y, 6, 11, .65);
    c.strokeStyle = '#e5e3a9';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 5, y + 7);
    c.lineTo(x + 5, y - 7);
    c.stroke();
  } else {
    oval(c, '#8a5133', x, y, 7, 10);
    for (let i = 0; i < 3; i++) oval(c, '#d69960', x, y - 5 + i * 5, 4, 1.4);
  }
}

export function createRenderer(canvas: HTMLCanvasElement, level: Level) {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D indisponibile.');
  canvas.width = width;
  canvas.height = height;
  const background = document.createElement('canvas');
  background.width = width;
  background.height = height;
  forest(background.getContext('2d')!);
  const {nx, ny} = level.domain;
  const sx = width / nx, sy = height / ny;
  const [dl, db, dr, dt] = level.diggable;
  const [gl, gb, gr, gt] = level.dam;
  const water = c.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, '#56d6c7');
  water.addColorStop(1, '#119b9f');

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
        }
      }
    }
    c.fillStyle = water;
    c.beginPath();
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        if (wet[y * nx + x]) c.rect(x * sx, (ny - y - 1) * sy, sx, sy);
    c.fill();
    c.fillStyle = '#a1ede0';
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        if (wet[y * nx + x] && !wet[(y+1) * nx + x] && !soil[(y+1) * nx + x])
          c.fillRect(x * sx, (ny - y - 1) * sy, sx, 2);

    const [, basinFloor, basinRight] = level.target.region;
    beaver(c, (basinRight - 1.6) * sx, (ny - basinFloor - 3) * sy);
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
