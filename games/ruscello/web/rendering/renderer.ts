import { beaver, collectible, forest, oval } from './artwork';
import { particleLayer } from './liquid';
import type { BarrierEdge } from './liquid';
import { inside, shovelRadiusM } from '../game/session';
import type { Level, Point } from '../game/session';
import type { Snapshot } from '../simulation/protocol';

function shovel(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.strokeStyle = '#fff5cb';
  c.lineWidth = 2;
  c.setLineDash([4, 5]);
  c.stroke();
  c.setLineDash([]);
  c.rotate(.65);
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.strokeStyle = '#694930';
  c.beginPath();
  c.moveTo(0, -4);
  c.lineTo(0, -30);
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = '#e7aa68';
  c.stroke();
  c.fillStyle = '#dae5d7';
  c.beginPath();
  c.moveTo(-7, -7);
  c.lineTo(7, -7);
  c.quadraticCurveTo(8, 2, 0, 8);
  c.quadraticCurveTo(-8, 2, -7, -7);
  c.fill();
  c.strokeStyle = '#41645d';
  c.stroke();
  oval(c, '#f4df9a', 0, 0, 2, 2);
  c.restore();
}

export function createRenderer(canvas: HTMLCanvasElement, level: Level) {
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D indisponibile.');
  const {nx, ny, widthM, heightM} = level.domain;
  const width = 576, height = width * heightM / widthM;
  const sx = width / nx, sy = height / ny;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  c.scale(canvas.width / width, canvas.height / height);
  const background = document.createElement('canvas');
  background.width = width;
  background.height = height;
  const backdrop = background.getContext('2d')!;
  forest(backdrop, width, height);

  const terrain = document.createElement('canvas');
  terrain.width = width;
  terrain.height = height;
  const soilContext = terrain.getContext('2d')!;
  const liquid = particleLayer(level.domain);
  let oldSoil = new Uint8Array();
  let openCells = new Path2D();
  let editableSoil = new Path2D();

  function refreshTerrain(soil: Uint8Array) {
    if (oldSoil.length === soil.length && oldSoil.every((value, i) => soil[i] === value)) return;
    oldSoil = Uint8Array.from(soil);
    const earth = editableSoil = new Path2D(), rock = new Path2D(), gate = new Path2D();
    openCells = new Path2D();
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const path = !soil[y * nx + x] ? openCells : inside(level.dam, x, y) ? gate
          : level.terrain.some(rect => inside(rect, x, y)) ? rock : earth;
        path.rect(x * sx, (ny - y - 1) * sy, sx, sy);
      }
    }
    const p = soilContext;
    p.clearRect(0, 0, width, height);
    p.fillStyle = '#806d63';
    p.fill(rock);
    p.fillStyle = '#bd8054';
    p.fill(earth);
    p.fillStyle = '#a56843';
    p.fill(gate);

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const i = y * nx + x;
        if (!soil[i]) continue;
        const px = x * sx, py = (ny - y - 1) * sy;
        const fixed = level.terrain.some(rect => inside(rect, x, y));
        if (inside(level.dam, x, y)) {
          p.fillStyle = '#d7a268';
          p.fillRect(px + 1, py + 1, sx - 2, sy - 2);
        } else if (fixed) {
          if ((x + y) % 4 === 0)
            oval(p, '#5e514a', px + 8, py + 9, 6, 2, -.28);
          if (!soil[i + nx]) {
            p.fillStyle = '#aa9281';
            p.fillRect(px, py, sx, 2);
          }
        } else {
          if ((x + 2 * y) % 3 === 0)
            oval(p, '#d39562', px + 3 + x % 9, py + 3 + y % 9, 1.6, 1, -.4);
          if (!soil[i + nx])
            oval(p, '#eab782', px + sx / 2, py + 2, sx * .48, 1.6);
        }
      }
    }
  }

  return (snapshot?: Snapshot, cursor?: Point, previous?: Snapshot, arrived = 0, radius = shovelRadiusM) => {
    c.drawImage(background, 0, 0);
    if (!snapshot) return;
    const {soil, phase, markers} = snapshot;
    refreshTerrain(soil);
    c.drawImage(terrain, 0, 0);
    const interval = previous ? Math.min(45, Math.max(8, (snapshot.time - previous.time) * 1000)) : 0;
    const blend = interval ? Math.min(1, Math.max(0, (performance.now() - arrived) / interval)) : 1;
    const barriers: BarrierEdge[] = [];
    const obstacleStates = new Map<number, {row: number; left: number; width: number}>();
    for (let i=0; i+3<snapshot.movingObstacles.length; i+=4) {
      const id = snapshot.movingObstacles[i]!;
      const row = snapshot.movingObstacles[i+1]!;
      const left = snapshot.movingObstacles[i+2]!;
      const widthCells = snapshot.movingObstacles[i+3]!;
      barriers.push({row,left,right:left+widthCells});
      obstacleStates.set(id,{row,left,width:widthCells});
    }
    c.save();
    c.clip(openCells);
    c.drawImage(liquid(markers, soil, previous?.markers, blend, barriers), 0, 0, width, height);
    c.restore();
    for (const [index, obstacle] of level.movingObstacles.entries()) {
      const state = obstacleStates.get(obstacle.id);
      if (!state) continue;
      const {row,left,width: widthCells} = state;
      const y = (ny - row) * sy;
      if (phase === 'planning') {
        c.save();
        c.strokeStyle = '#f2df9e';
        c.lineWidth = 2;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.moveTo(obstacle.left * sx, y);
        c.lineTo((obstacle.left + obstacle.travel + obstacle.width) * sx, y);
        c.stroke();
        c.restore();
      }
      c.strokeStyle = index % 2 ? '#554b45' : '#394e48';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(left * sx, y);
      c.lineTo((left + widthCells) * sx, y);
      c.stroke();
      c.strokeStyle = '#b6c1a8';
      c.lineWidth = 2;
      c.stroke();
    }

    const [basinLeft, floor, basinRight, top] = level.target.region;
    c.save();
    c.strokeStyle = '#fff1beac';
    c.lineWidth = 2;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(basinLeft * sx, (ny - top) * sy);
    c.lineTo(basinRight * sx, (ny - top) * sy);
    c.stroke();
    c.restore();
    beaver(c, (basinRight - 2.5) * sx, (ny - floor) * sy, false, phase === 'won');
    level.collectibles.forEach(({region: [left, bottom, right, cap]}, index) => {
      collectible(c, index, (left + right) * sx / 2, (ny - (bottom + cap) / 2) * sy,
        !!snapshot.collected[index]);
    });
    if (cursor && (phase === 'planning' || phase === 'running')) {
      const x = cursor[0] * sx, y = (ny - cursor[1]) * sy;
      const rx = radius * width / widthM, ry = radius * height / heightM;
      c.save();
      c.clip(editableSoil);
      oval(c, '#fff2b542', x, y, rx, ry);
      c.restore();
      shovel(c, x, y, rx, ry);
    }
  };
}
