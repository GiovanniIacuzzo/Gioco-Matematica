import assert from "node:assert/strict";
import makeEngine from "../build/wasm/ruscello_wasm.mjs";

const engine = await makeEngine();
const rest = (depth, bed) => ({ depth, bed, normal: 0, tangent: 0 });
const result = engine.faceFlux(rest(.75, .25), rest(.25, .75), .5);
assert.ok(Math.abs(result.mass) < 1e-14);
assert.ok(Math.abs(result.normalLeft - 9.81 * .75 ** 2 / 2) < 1e-14);
console.log("Faccia idraulica verificata anche in WebAssembly.");

const bed = new engine.Bed();
const water = new engine.WaterState();
let grid;
try {
  for (let i = 0; i < 128 * 64; i += 1) {
    bed.push_back(i % 128 < 64 ? .1 : .3);
    water.push_back({ h: i % 128 < 64 ? .3 : .1, hu: 0, hv: 0 });
  }
  grid = new engine.Grid({ cols: 128, rows: 64, dx: .03125, dy: .03125, manning: .025,
    periodicX: false, periodicY: false }, bed, water);
  const initial = grid.volume();
  grid.advanceTo(.12);
  assert.equal(grid.time(), .12);
  assert.ok(Math.abs(grid.volume() - initial) < 1e-13);
} finally {
  grid?.delete();
  water.delete();
  bed.delete();
}
console.log("Griglia 128 × 64 e conservazione verificate in WebAssembly.");
