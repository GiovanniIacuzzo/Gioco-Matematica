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

export function createLandscape(context, level, width, height, chapter = 0) {
  const land = context.createImageData(width, height);
  const surface = context.createImageData(width, height);
  const wet = new Uint8Array(width * height);
  const samples = [];
  const rocks = [];
  const plants = [];
  const { cols, rows } = level.grid;
  const cellIndex = (x, y) => Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x));
  const fixtures = [...level.sources, ...level.outlets];
  const grove = chapter === 1 ? [22, 21] : [34, 24];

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
      if (chapter) {
        land.data[i * 4] = color[0] * (chapter === 2 ? 0.79 : 1.08);
        land.data[i * 4 + 1] = color[1] * (chapter === 2 ? 0.82 : 0.92);
        land.data[i * 4 + 2] = color[2] * (chapter === 2 ? 1.10 : 0.87);
      }
      if (chapter === 2 && bank > 41 && coarse > 0.64 && (py < height * 0.24 || py > height * 0.77)) {
        const snow = fine > 0.42 ? [167, 180, 176] : [126, 145, 145];
        land.data.set(snow, i * 4);
      }
      land.data[i * 4 + 3] = 255;

      if (bank > 40 && px > 16 && px < width - 16 && py > 18 && py < height - 14 &&
          px % grove[0] === 0 && py % grove[1] === 0 && fine > 0.22) {
        plants.push({ px, py, size: fine > 0.63 ? (chapter === 1 ? 12 : 10) : 5, seed: coarse });
      }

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

  function tile(x, y, color) {
    land.data.set(color, (y * width + x) * 4);
  }
  for (const { px, py, size, seed } of plants) {
    const crown = chapter === 2 ? [46, 75, 67] : chapter === 1 ? [55, 94, 54] : [47, 94, 62];
    for (let y = -size; y <= size; y += 1) {
      for (let x = -size; x <= size; x += 1) {
        const d = Math.hypot(x, y * 1.2);
        if (d > size - (noise(x + px, y + py) > 0.65 ? 1 : 0)) continue;
        const light = y < -2 ? 14 : d > size - 2 ? -13 : 0;
        tile(px + x, py + y, crown.map((value) => value + light));
      }
    }
    for (let i = 0; i < 5; i += 1) {
      const x = px + (i % 3) * 4 - 5;
      const y = py + 7 + Math.floor(i / 3) * 2;
      if (seed > 0.36) tile(x, y, chapter === 2 ? [191, 157, 177] : [237, 191, 111]);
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
