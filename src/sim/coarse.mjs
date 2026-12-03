import { shallowWater } from "../core/saint-venant.mjs";
import { createForcing, village } from "../game/structures.mjs";

const axes = ["bed", "depth", "momentumX", "momentumY"];
export function coarsen(field) {
  const cols = field.cols / 2, rows = field.rows / 2;
  if (!Number.isInteger(cols) || !Number.isInteger(rows)) throw new Error("La griglia richiede dimensioni pari.");
  const grid = { cols, rows, dx: 4 / cols };
  for (const axis of axes) {
    grid[axis] = Float64Array.from({ length: cols * rows }, (_, cell) => {
      const i = 2 * (cell % cols) + 2 * field.cols * Math.floor(cell / cols);
      const n = field.cols, a = field[axis];
      return (a[i] + a[i + 1] + a[i + n] + a[i + n + 1]) / 4;
    });
  }
  return grid;
}

export function spatialPreview(field, level, controls, horizonS) {
  if (!Number.isFinite(horizonS) || horizonS <= 0 || horizonS > 3) throw new RangeError("Orizzonte non valido.");
  const grid = coarsen(field);
  const { source } = createForcing(grid, level, () => controls, field.time);
  const model = shallowWater({ ...grid, source, manning: .025,
    obstacles: controls.log ? [controls.log] : [] });
  const result = model.until(horizonS);
  result.time += field.time;
  const cell = Math.floor(village[1] / grid.dx) * grid.cols + Math.floor(village[0] / grid.dx);
  return { field: result, etaM: result.bed[cell] + result.depth[cell] };
}
