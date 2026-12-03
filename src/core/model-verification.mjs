import { harmonicCase } from "./elliptic.mjs";
import { convergenceOrder, diffuse, gaussian, linearTank, tankHistory } from "./model-lessons.mjs";
import { ritter, shallowWater } from "./saint-venant.mjs";

export function tankCase(step) {
  const options = { area: 1.4, inflow: 0.9, outlet: 1.6, initial: 1.8, duration: 4, step };
  const { history, unstable } = tankHistory(options);
  const x = Float64Array.from(history, ({ t }) => t);
  const values = Float64Array.from(history, ({ h }) => h);
  const reference = x.map((t) => linearTank(t, options));
  return { x, values, reference, unstable, error: Math.abs(values.at(-1) - reference.at(-1)), step };
}

export function diffusionCase(cells, method = "fv", unsafe = false) {
  const length = 8, duration = 0.3, diffusivity = 0.1;
  const dx = length / cells;
  const target = 1.15 * dx ** 2 / diffusivity;
  const { positions: x, h: values, time, unstable } = diffuse({ cells, length, diffusivity, duration,
    initial: (p) => gaussian(p, 0), method, step: unsafe ? target : undefined });
  const reference = x.map((p) => gaussian(p, time));
  const error = values.reduce((sum, h, i) => sum + Math.abs(h - reference[i]) * dx, 0);
  return { x, values, reference, unstable, error, duration: time, cells };
}

export function damCase(cols, { rows = 1, duration = 0.6, unsafe = false } = {}) {
  const dx = 16 / cols, dy = rows === 1 ? 1 : 0.16;
  const x = Float64Array.from({ length: cols }, (_, i) => (i + 0.5) * dx - 8);
  const initial = Float64Array.from({ length: cols * rows }, (_, i) => x[i % cols] < 0 ? 1 : 0);
  const model = shallowWater({ cols, rows, dx, dy, depth: initial });
  let state;
  let unstable = "";
  try {
    state = model.until(duration, unsafe ? { fixedStep: dx / 0.8 } : {});
  } catch (error) {
    unstable = error.message;
    state = model.snapshot();
  }
  const values = state.depth.slice(0, cols);
  const reference = x.map((p) => ritter(p, state.time).h);
  const error = values.reduce((sum, h, i) => sum + Math.abs(h - reference[i]) * dx, 0);
  return { x, values, reference, unstable, error, ...state };
}

export function lakeCase(cols = 40, rows = 20) {
  const dx = 4 / cols, dy = 2 / rows;
  const bed = Float64Array.from({ length: cols * rows }, (_, i) =>
    0.28 + 0.43 * Math.sin((i % cols + 0.5) * dx * 2) ** 2 * Math.cos((Math.floor(i / cols) + 0.5) * dy) ** 2);
  const depth = bed.map((height) => Math.max(0, 0.61 - height));
  const model = shallowWater({ cols, rows, dx, dy, bed, depth, manning: 0.025 });
  const state = model.until(2);
  const error = state.depth.reduce((max, h, i) => Math.max(max, Math.abs(h - depth[i])), 0);
  return { ...state, error, momentum: state.momentumX.reduce((max, m, i) =>
    Math.max(max, Math.hypot(m, state.momentumY[i])), 0) };
}

export function wallCase(angle, useWall, time) {
  const cols = 64, rows = 32, dx = 4 / cols;
  const log = { x: 2, y: 1, angle, length: 1.30, width: 0.19 };
  const depth = Float64Array.from({ length: cols * rows }, (_, i) => i % cols < cols / 3 ? 0.55 : 0.06);
  const model = shallowWater({ cols, rows, dx, depth, manning: 0.018, obstacles: useWall ? [log] : [] });
  return { ...model.until(time), log, width: 4, height: 2 };
}

export function verification() {
  const groups = [
    { id: "tank", label: "Bacino · Eulero / esponenziale", grid: "Δt (s)", benchmark: "Errore finale su h (m)",
      sizes: [0.2, 0.1, 0.05, 0.025], run: (n) => tankCase(n) },
    { id: "diffusion", label: "Diffusione · gaussiana", grid: "Celle", benchmark: "Errore L¹ spaziale",
      sizes: [64, 128, 256, 512], run: (n) => diffusionCase(n) },
    { id: "dam", label: "Rottura di diga · Ritter", grid: "Celle longitudinali", benchmark: "Errore L¹ spaziale",
      sizes: [80, 160, 320, 640], run: (n) => damCase(n) },
    { id: "fem", label: "P1 stazionario · soluzione armonica esatta", grid: "Celle longitudinali", benchmark: "Errore L² ai baricentri",
      sizes: [8, 16, 32, 64], run: harmonicCase }
  ];
  return groups.map(({ sizes, run, ...item }) => {
    let previous;
    const rows = sizes.map((size) => {
      const result = run(size);
      const order = previous ? convergenceOrder(previous, result.error) : null;
      previous = result.error;
      return { size, order, error: result.error, massError: result.massError };
    });
    return { ...item, rows };
  });
}
