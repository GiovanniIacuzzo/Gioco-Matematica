export const pixelSize = 2;

function noise(x, y) {
  const bits = Math.imul(x + 373, 374761393) ^ Math.imul(y + 619, 668265263);
  return ((Math.imul(bits ^ (bits >>> 13), 1274126177) >>> 0) % 4096) / 4096;
}

function bankDistance(terrain, x, y) {
  let distance = Infinity;
  for (const { from, to, radius } of terrain) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const t = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)));
    distance = Math.min(distance, Math.hypot(x - from.x - t * dx, y - from.y - t * dy) - radius);
  }
  return distance;
}

const meadow = [[77, 111, 69], [87, 124, 73], [98, 134, 78]];
const grass = [[62, 94, 58], [112, 145, 80], [136, 155, 83]];
const earth = [[90, 75, 58], [126, 101, 69], [157, 125, 81]];
const gravel = [[123, 108, 80], [153, 135, 99], [181, 159, 112]];
const water = [[86, 175, 161], [52, 148, 153], [34, 123, 142], [24, 93, 122], [17, 72, 103]];
const choose = (palette, value) => palette[Math.min(palette.length - 1, Math.floor(value * palette.length))];

export function createLandscape(context, level, width, height) {
  const land = context.createImageData(width, height);
  const surface = context.createImageData(width, height);
  const wet = new Uint8Array(width * height);
  const samples = [];
  const rocks = [];
  const { cols, rows } = level.grid;
  const cellIndex = (x, y) => Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x));
  const fixtures = [level.source, ...level.outlets];

  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const i = py * width + px;
      const x = (px + 0.5) * pixelSize;
      const y = (py + 0.5) * pixelSize;
      const fine = noise(px, py);
      const coarse = noise(Math.floor(px / 5), Math.floor(py / 5));
      const bank = bankDistance(level.terrain, x, y) + 2.8 * (coarse - 0.5);
      const texture = fine * 0.62 + coarse * 0.38;
      let color;
      if (bank > 13) {
        const tuft = py % 4 === 1 && noise(Math.floor(px / 3), Math.floor(py / 4)) > 0.81;
        color = tuft ? choose(grass, fine) : choose(meadow, 0.74 * coarse + 0.26 * fine);
      } else if (bank > 5) color = choose(grass, texture);
      else if (bank > -2) color = choose(earth, texture);
      else color = choose(gravel, texture);

      land.data.set(color, i * 4);
      land.data[i * 4 + 3] = 255;

      const shore = bank > -5 && bank < 2;
      if (px % 21 === 0 && py % 19 === 0 && (shore || (bank > 18 && bank < 38)) && fine > 0.32 &&
          fixtures.every((fixture) => Math.hypot(x - fixture.x, y - fixture.y) > 40)) {
        rocks.push({ x: px, y: py, shore, width: shore ? 7 : fine > 0.74 ? 14 : 9 });
      }

      if (bank > 0) continue;
      const gx = x / level.cellSize - 0.5;
      const gy = y / level.cellSize - 0.5;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);
      const u = gx - cx;
      const v = gy - cy;
      samples.push({
        i, texture: fine < 0.11 ? 9 : 0,
        a: cellIndex(cx, cy), b: cellIndex(cx + 1, cy), c: cellIndex(cx, cy + 1), d: cellIndex(cx + 1, cy + 1),
        u, v
      });
    }
  }

  return {
    rocks,
    wet,
    update(depth) {
      surface.data.set(land.data);
      wet.fill(0);
      for (const { i, texture, a, b, c, d, u, v } of samples) {
        const top = depth[a] * (1 - u) + depth[b] * u;
        const bottom = depth[c] * (1 - u) + depth[d] * u;
        const local = top * (1 - v) + bottom * v;
        if (local < 0.00055) continue;
        const shade = Math.min(3.999, Math.sqrt(local) * 11);
        const band = Math.floor(shade);
        const mix = shade - band;
        const pixel = i * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          surface.data[pixel + channel] = Math.round(
            water[band][channel] * (1 - mix) + water[band + 1][channel] * mix + texture);
        }
        wet[i] = 1;
      }
    },
    paint() {
      context.putImageData(surface, 0, 0);
    }
  };
}
