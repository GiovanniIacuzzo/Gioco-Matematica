import { faceOpening } from "./geometry.mjs";

const dry = 1e-10;

// Cell means are h, hu and hv. Faces share a mass flux and use distinct
// hydrostatic momentum corrections for the beds on either side.
export function shallowWater({ cols, rows, dx, dy = dx, gravity = 9.81, manning = 0,
  bed, depth, momentumX, momentumY, obstacles = [], source, trackSources = false }) {
  const size = cols * rows;
  if (![cols, rows].every((n) => Number.isInteger(n) && n > 0) ||
      ![dx, dy, gravity].every((n) => Number.isFinite(n) && n > 0) ||
      !Number.isFinite(manning) || manning < 0 ||
      ![bed, depth, momentumX, momentumY].every((array) => array == null || array.length === size)) {
    throw new RangeError("Griglia Saint-Venant non valida.");
  }
  const z = Float64Array.from(bed ?? new Float64Array(size));
  let h = Float64Array.from(depth ?? new Float64Array(size));
  let mx = Float64Array.from(momentumX ?? new Float64Array(size));
  let my = Float64Array.from(momentumY ?? new Float64Array(size));
  let nextH = h.slice(), nextX = mx.slice(), nextY = my.slice();
  if (![z, h, mx, my].every((array) => array.every(Number.isFinite)) || h.some((value) => value < 0)) {
    throw new RangeError("Stato idraulico iniziale non valido.");
  }
  const east = new Float64Array(size).fill(1);
  const south = new Float64Array(size).fill(1);
  const opening = (face) => {
    const fraction = faceOpening(obstacles, face);
    return fraction < 1e-12 ? 0 : fraction;
  };
  const exchanged = trackSources ? new Float64Array(size) : null;
  let time = 0;
  let added = 0;
  let steps = 0;
  let cflPeak = 0;
  const volume = () => h.reduce((sum, value) => sum + value, 0) * dx * dy;
  const initial = volume();
  function setObstacles(walls) {
    obstacles = walls;
    east.fill(1);
    south.fill(1);
    for (let i = 0; i < size && walls.length; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      east[i] = opening({ x: (col + 1) * dx, y: row * dy, dx: 0, dy });
      south[i] = opening({ x: col * dx, y: (row + 1) * dy, dx, dy: 0 });
    }
  }
  setObstacles(obstacles);

  function spectralRate(horizon) {
    let fastestX = 0;
    let fastestY = 0;
    for (let i = 0; i < size; i += 1) {
      const prospective = h[i] + (source ? horizon * Math.max(0, source(i, time, h[i])) : 0);
      if (prospective <= dry) continue;
      const wave = Math.sqrt(gravity * prospective);
      fastestX = Math.max(fastestX, (h[i] > dry ? Math.abs(mx[i] / h[i]) : 0) + wave);
      fastestY = Math.max(fastestY, (h[i] > dry ? Math.abs(my[i] / h[i]) : 0) + wave);
    }
    return fastestX / dx + (rows > 1 ? fastestY / dy : 0);
  }

  function exchange(left, right, fraction, normal, tangent, nextNormal, nextTangent, dtOverLength) {
    if (h[left] === 0 && h[right] === 0) return;
    const bedFace = Math.max(z[left], z[right]);
    const l = Math.max(0, h[left] + z[left] - bedFace);
    const r = Math.max(0, h[right] + z[right] - bedFace);
    const ul = h[left] > dry ? normal[left] / h[left] : 0;
    const ur = h[right] > dry ? normal[right] / h[right] : 0;
    const vl = h[left] > dry ? tangent[left] / h[left] : 0;
    const vr = h[right] > dry ? tangent[right] / h[right] : 0;
    const speed = Math.max(Math.abs(ul) + Math.sqrt(gravity * l), Math.abs(ur) + Math.sqrt(gravity * r));
    const ml = l * ul;
    const mr = r * ur;
    const tl = l * vl;
    const tr = r * vr;
    const pressureL = 0.5 * gravity * h[left] ** 2;
    const pressureR = 0.5 * gravity * h[right] ** 2;
    const pL = 0.5 * gravity * l * l;
    const pR = 0.5 * gravity * r * r;
    const mass = 0.5 * fraction * (ml + mr - speed * (r - l));
    const momentum = 0.5 * fraction * (ml * ul + pL + mr * ur + pR - speed * (mr - ml));
    const cross = 0.5 * fraction * (ml * vl + mr * vr - speed * (tr - tl));
    nextH[left] -= dtOverLength * mass;
    nextH[right] += dtOverLength * mass;
    // The closed part carries wall pressure and exactly zero normal mass flux.
    nextNormal[left] -= dtOverLength * (momentum + pressureL - fraction * pL);
    nextNormal[right] += dtOverLength * (momentum + pressureR - fraction * pR);
    nextTangent[left] -= dtOverLength * cross;
    nextTangent[right] += dtOverLength * cross;
  }

  function advance(dt) {
    nextH.set(h);
    nextX.set(mx);
    nextY.set(my);
    for (let i = 0; i < size; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const pressure = 0.5 * gravity * h[i] ** 2;
      if (col === 0) nextX[i] += dt / dx * pressure;
      if (col + 1 < cols) exchange(i, i + 1, east[i], mx, my, nextX, nextY, dt / dx);
      else nextX[i] -= dt / dx * pressure;
      if (rows < 2) continue;
      if (row === 0) nextY[i] += dt / dy * pressure;
      if (row + 1 < rows) exchange(i, i + cols, south[i], my, mx, nextY, nextX, dt / dy);
      else nextY[i] -= dt / dy * pressure;
    }
    let sourceVolume = 0;
    for (let i = 0; i < size; i += 1) {
      if (source) {
        const rate = source(i, time, h[i]);
        const delta = dt * rate;
        nextH[i] += delta;
        sourceVolume += delta * dx * dy;
        if (exchanged) exchanged[i] += delta * dx * dy;
        if (rate < 0 && h[i] > dry && nextH[i] >= 0) {
          const retained = nextH[i] / (nextH[i] - delta);
          nextX[i] *= retained;
          nextY[i] *= retained;
        }
      }
      if (!Number.isFinite(nextH[i]) || nextH[i] < -1e-12 ||
          !Number.isFinite(nextX[i]) || !Number.isFinite(nextY[i])) {
        throw new RangeError(`Schema instabile a t=${(time + dt).toFixed(4)} s: passo troppo grande per la griglia o il termine sorgente.`);
      }
      if (nextH[i] <= dry) {
        // This only clears round-off and velocity in practically dry cells.
        nextH[i] = Math.max(0, nextH[i]);
        nextX[i] = 0;
        nextY[i] = 0;
      } else if (manning) {
        const speed = Math.hypot(nextX[i], nextY[i]) / nextH[i];
        const damping = 1 + dt * gravity * manning ** 2 * speed / nextH[i] ** (4 / 3);
        nextX[i] /= damping;
        nextY[i] /= damping;
      }
    }
    [h, nextH] = [nextH, h];
    [mx, nextX] = [nextX, mx];
    [my, nextY] = [nextY, my];
    added += sourceVolume;
    time += dt;
    steps += 1;
  }

  return {
    setObstacles,
    until(target, { cfl = 0.40, fixedStep, borrowed = false } = {}) {
      if (!Number.isFinite(target) || target < time || !Number.isFinite(cfl) || cfl <= 0 ||
          fixedStep !== undefined && (!Number.isFinite(fixedStep) || fixedStep <= 0)) {
        throw new RangeError("Tempo o passo non valido.");
      }
      while (target - time > 1e-12) {
        const rate = spectralRate(target - time);
        const dt = Math.min(target - time, fixedStep ?? (rate ? cfl / rate : target - time));
        advance(dt);
        cflPeak = Math.max(cflPeak, dt * rate);
      }
      return this.snapshot(borrowed);
    },
    snapshot(borrowed = false) {
      const mass = volume();
      // The Worker can synchronously pack borrowed arrays before advancing again.
      const copy = (array) => borrowed ? array : array?.slice();
      return { cols, rows, time, steps, cflPeak, mass, added, massError: mass - initial - added,
        exchanged: copy(exchanged), depth: copy(h), momentumX: copy(mx), momentumY: copy(my), bed: copy(z),
        east: copy(east), south: copy(south) };
    }
  };
}

export function ritter(x, time, { height = 1, gravity = 9.81 } = {}) {
  if (time <= 0) return { h: x < 0 ? height : 0, u: 0 };
  const c0 = Math.sqrt(gravity * height);
  const xi = x / time;
  if (xi <= -c0) return { h: height, u: 0 };
  if (xi >= 2 * c0) return { h: 0, u: 0 };
  return { h: ((2 * c0 - xi) / 3) ** 2 / gravity, u: 2 * (c0 + xi) / 3 };
}
