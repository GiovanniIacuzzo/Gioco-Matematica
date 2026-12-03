export function linearTank(t, { area = 1, inflow = 1, outlet = 1, initial = 0 } = {}) {
  if (!outlet) return initial + t * inflow / area;
  const equilibrium = inflow / outlet;
  return equilibrium + (initial - equilibrium) * Math.exp(-outlet * t / area);
}

export function tankHistory({ area = 1, inflow = 1, outlet = 1, initial = 0, nonlinear = false, duration = 4, step = 0.1 } = {}) {
  if (![area, duration, step].every((value) => Number.isFinite(value) && value > 0) ||
      ![initial, outlet].every((value) => Number.isFinite(value) && value >= 0) ||
      typeof inflow !== "function" && !Number.isFinite(inflow)) throw new RangeError("Bacino non valido.");
  const history = [{ t: 0, h: initial }];
  let h = initial;
  let t = 0;
  let unstable = false;
  while (t < duration - 1e-12) {
    const dt = Math.min(step, duration - t);
    const q = typeof inflow === "function" ? inflow(t) : inflow;
    const out = outlet * (nonlinear ? Math.sqrt(h) : h);
    const next = h + dt * (q - out) / area;
    t += dt;
    history.push({ t, h: next });
    if (next < 0 || !Number.isFinite(next)) { unstable = true; break; }
    h = next;
  }
  return { history, unstable };
}

export function gaussian(x, time, diffusivity = 0.1, age = 0.12) {
  const t = age + time;
  return Math.exp(-(x ** 2) / (4 * diffusivity * t)) / Math.sqrt(4 * Math.PI * diffusivity * t);
}

export function diffuse({ cells, length, diffusivity, duration, initial, method = "fv", step, barrier = -1 }) {
  if (!Number.isInteger(cells) || cells < 2 ||
      ![length, diffusivity, duration].every((n) => Number.isFinite(n) && n > 0) ||
      step !== undefined && (!Number.isFinite(step) || step <= 0) || !["fd", "fv"].includes(method)) {
    throw new RangeError("Canale non valido.");
  }
  const dx = length / cells;
  const positions = Float64Array.from({ length: cells }, (_, i) => (i + 0.5) * dx - length / 2);
  let h = Float64Array.from(positions, initial);
  let next = h.slice();
  const flux = new Float64Array(cells + 1);
  let time = 0;
  let unstable = false;
  while (time < duration - 1e-12) {
    const dt = Math.min(duration - time, step ?? 0.42 * dx ** 2 / diffusivity);
    if (method === "fv") {
      for (let j = 1; j < cells; j += 1) flux[j] = j === barrier ? 0 : -diffusivity * (h[j] - h[j - 1]) / dx;
      for (let i = 0; i < cells; i += 1) next[i] = h[i] - dt / dx * (flux[i + 1] - flux[i]);
    } else {
      for (let i = 0; i < cells; i += 1) {
        const left = i === barrier ? h[i] : h[Math.max(0, i - 1)];
        const right = i + 1 === barrier ? h[i] : h[Math.min(cells - 1, i + 1)];
        next[i] = h[i] + diffusivity * dt / dx ** 2 * (left - 2 * h[i] + right);
      }
    }
    [h, next] = [next, h];
    time += dt;
    if (h.some((value) => !Number.isFinite(value) || value < -1e-12)) { unstable = true; break; }
  }
  return { positions, h, time, unstable };
}

export const convergenceOrder = (coarse, fine, ratio = 2) => Math.log(coarse / fine) / Math.log(ratio);
