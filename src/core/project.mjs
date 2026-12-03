import { faceOpening } from "./geometry.mjs";
import { shallowWater } from "./saint-venant.mjs";

const cols = 64;
const rows = 32;
const dx = 0.0625;
const area = dx ** 2;
const width = cols * dx;
const height = rows * dx;
const duration = 1.15;
const probes = [10 * cols + 29, 20 * cols + 43];
const candidates = [0.09, 0.3, 0.8];
const coordinates = Array.from({ length: cols * rows }, (_, i) =>
  [((i % cols) + 0.5) * dx, (Math.floor(i / cols) + 0.5) * dx]);
const bed = Float64Array.from(coordinates, ([x, y]) => 0.13 - 0.026 * x + 0.04 * (y - 1) ** 2);
const initial = Float64Array.from(coordinates, ([x, y], i) =>
  Math.max(0, 0.19 + 0.54 * Math.exp(-(((x - 0.43) / 0.69) ** 2) - ((y - 1.32) / 0.76) ** 2) - bed[i]));
const village = coordinates.map(([x, y]) => x >= 2.85 && x <= 3.9 && y >= 0.95 && y <= 1.85);
const villageArea = village.filter(Boolean).length * area;
const protection = (depth) => depth.reduce((sum, h, i) => sum + (village[i] ? h * area : 0), 0);

function dataFor(variant) {
  const scale = 1 + (variant % 4) * 0.03;
  return { bed, depth: initial.map((value) => value * scale) };
}

function diffuse2d(conductivity, obstacle, variant, time = duration) {
  let { depth } = dataFor(variant);
  let next = depth.slice();
  const faces = [];
  const obstacles = obstacle ? [obstacle] : [];
  for (const [i, [x, y]] of coordinates.entries()) {
    if (i % cols < cols - 1) faces.push([i, i + 1, faceOpening(obstacles, { x: x + dx / 2, y: y - dx / 2, dx: 0, dy: dx })]);
    if (i < depth.length - cols) faces.push([i, i + cols, faceOpening(obstacles, { x: x - dx / 2, y: y + dx / 2, dx, dy: 0 })]);
  }
  let t = 0;
  while (time - t > 1e-12) {
    const dt = Math.min(time - t, 0.22 * area / conductivity);
    const factor = dt * conductivity / area;
    next.set(depth);
    for (const [a, b, weight] of faces) {
      // The simple model deliberately assumes a flat bed.
      const transfer = factor * weight * (depth[a] - depth[b]);
      next[a] -= transfer;
      next[b] += transfer;
    }
    [depth, next] = [next, depth];
    t += dt;
  }
  return depth;
}

export function project(placement, { variant = 0, conductivity = 0.8 } = {}) {
  const obstacle = placement && { ...placement, length: 1.87, width: 0.17 };
  const geometry = dataFor(variant);
  const model = shallowWater({ cols, rows, dx, ...geometry, manning: 0.018, obstacles: obstacle ? [obstacle] : [] });
  const result = model.until(duration);
  const simple = diffuse2d(conductivity, obstacle, variant);
  return { ...result, obstacle, width, height, estimate: protection(simple), actual: protection(result.depth), limit: 0.145 + (variant % 4) * 0.006 };
}

export function calibration(variant = 0) {
  const geometry = dataFor(variant);
  const observed = shallowWater({ cols, rows, dx, ...geometry, manning: 0.018 }).until(0.7);
  const observations = probes.map((index) => Math.round(observed.depth[index] * 1000) / 1000);
  const models = candidates.map((conductivity) => {
    const depth = diffuse2d(conductivity, null, variant, 0.7);
    const predictions = probes.map((index) => Math.round(depth[index] * 1000) / 1000);
    return { conductivity, predictions, error: predictions.reduce((sum, value, i) => sum + (value - observations[i]) ** 2, 0) };
  });
  return { observations, models, best: models.reduce((a, b) => a.error < b.error ? a : b) };
}

export function projectEstimate(placement, { variant = 0, conductivity = 0.8 } = {}) {
  const obstacle = { ...placement, length: 1.87, width: 0.17 };
  const geometry = dataFor(variant);
  const depth = diffuse2d(conductivity, obstacle, variant);
  return { ...geometry, depth, cols, rows, meanDepth: protection(depth) / villageArea, villageArea,
    limit: 0.145 + (variant % 4) * 0.006, obstacle };
}
