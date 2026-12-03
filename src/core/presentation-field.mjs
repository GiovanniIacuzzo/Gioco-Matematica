import { shallowWater } from "./saint-venant.mjs";

export function presentationField() {
  const cols = 64, rows = 32, dx = 0.0625;
  const bed = new Float64Array(cols * rows);
  const depth = new Float64Array(cols * rows);
  for (let i = 0; i < bed.length; i += 1) {
    const x = (i % cols + 0.5) * dx;
    const y = (Math.floor(i / cols) + 0.5) * dx;
    const axis = 0.98 + 0.24 * Math.sin(1.84 * x - 0.47);
    const distance = Math.abs(y - axis);
    const side = Math.max(0, Math.min(1, (distance - 0.26) / 0.34));
    bed[i] = 0.062 - 0.01 * x + 0.27 * side * side * (3 - 2 * side);
    const wave = 0.172 + 0.085 * Math.exp(-((x - 0.65) ** 2) / 0.3);
    depth[i] = Math.max(0, wave - bed[i]);
  }
  const obstacle = { x: 2.26, y: 0.91, length: 0.95, width: 0.13, angle: Math.PI / 3 };
  const flow = shallowWater({ cols, rows, dx, bed, depth, manning: 0.025, obstacles: [obstacle] });
  return { ...flow.until(0.55), obstacle };
}
