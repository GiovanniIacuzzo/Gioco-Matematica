import type { Domain } from '../../../../bindings/typescript/engine';

const samplesPerCell = 4;
const support = .83;
const supportSquared = support ** 2;

/** Visual support on a MAC cell neighborhood. Diagonal support cannot cross a rock corner. */
export function visibleNeighbor(soil: Uint8Array, nx: number, x: number, y: number, tx: number, ty: number) {
  return !soil[ty * nx + tx] && (tx === x || ty === y || (!soil[y * nx + tx] && !soil[ty * nx + x]));
}

export interface BarrierEdge { row: number; left: number; right: number }

export function crossesBarrier(barriers: readonly BarrierEdge[], ax: number, ay: number, bx: number, by: number) {
  return barriers.some(barrier => {
    if ((ay < barrier.row) === (by < barrier.row) || by === ay) return false;
    const x = ax + (bx-ax) * (barrier.row-ay) / (by-ay);
    return x >= barrier.left && x < barrier.right;
  });
}

export function particleLayer(d: Domain) {
  const {nx, ny} = d;
  const w = nx * samplesPerCell, h = ny * samplesPerCell;
  const field = new Float32Array(w * h);
  const buffer = document.createElement('canvas');
  buffer.width = w;
  buffer.height = h;
  const context = buffer.getContext('2d')!;
  const image = context.createImageData(w, h);
  const sx = nx / d.widthM, sy = ny / d.heightM;
  const col = (x: number) => Math.min(nx - 1, Math.max(0, Math.floor(x)));
  const row = (y: number) => Math.min(ny - 1, Math.max(0, Math.floor(y)));

  function clearSegment(soil: Uint8Array, ax: number, ay: number, bx: number, by: number) {
    const n = Math.ceil(4 * Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
    let x = col(ax), y = row(ay);
    if (soil[y * nx + x]) return false;
    for (let k = 1; k <= n; k++) {
      const px = col(ax + (bx - ax) * k / n), py = row(ay + (by - ay) * k / n);
      if (!visibleNeighbor(soil, nx, x, y, px, py)) return false;
      x = px;
      y = py;
    }
    return true;
  }

  return (markers: Float32Array, soil: Uint8Array, previous?: Float32Array, blend = 1,
      barriers: readonly BarrierEdge[] = []) => {
    field.fill(0);
    for (let i = 0; i < markers.length; i += 2) {
      let x = markers[i]! * sx, y = markers[i + 1]! * sy;
      if (previous?.length === markers.length && blend < 1) {
        const ax = previous[i]! * sx, ay = previous[i + 1]! * sy;
        if (clearSegment(soil, ax, ay, x, y) && !crossesBarrier(barriers, ax, ay, x, y)) {
          x = ax + blend * (x - ax);
          y = ay + blend * (y - ay);
        }
      }
      const cx = col(x), cy = row(y);
      if (soil[cy * nx + cx]) continue;
      const left = Math.max(0, Math.floor((x - support) * samplesPerCell));
      const right = Math.min(w, Math.ceil((x + support) * samplesPerCell));
      const bottom = Math.max(0, Math.floor((y - support) * samplesPerCell));
      const top = Math.min(h, Math.ceil((y + support) * samplesPerCell));
      for (let j = bottom; j < top; j++) {
        const yy = ((j + .5) / samplesPerCell - y) ** 2;
        for (let k = left; k < right; k++) {
          const r2 = yy + ((k + .5) / samplesPerCell - x) ** 2;
          if (r2 >= supportSquared || !visibleNeighbor(soil, nx, cx, cy,
            Math.floor(k / samplesPerCell), Math.floor(j / samplesPerCell))) continue;
          if (crossesBarrier(barriers, x, y, (k+.5)/samplesPerCell, (j+.5)/samplesPerCell)) continue;
          const index = (h - 1 - j) * w + k;
          field[index] = field[index]! + (1 - r2 / supportSquared) ** 2;
        }
      }
    }
    for (let p = 0; p < field.length; p++) {
      const density = field[p]!;
      const alpha = Math.min(.94, Math.max(0, (density - .12) * 2.2));
      const shine = Math.min(1, Math.max(0, (density - (field[p - w] ?? 0)) * 1.7));
      image.data[p * 4] = 23 + shine * 119;
      image.data[p * 4 + 1] = 164 + shine * 66;
      image.data[p * 4 + 2] = 164 + shine * 57;
      image.data[p * 4 + 3] = 255 * alpha;
    }
    context.putImageData(image, 0, 0);
    return buffer;
  };
}
