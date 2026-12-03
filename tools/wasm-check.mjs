import assert from "node:assert/strict";
import makeEngine from "../build/wasm/ruscello_wasm.mjs";

const engine = await makeEngine();
const rest = (depth, bed) => ({ depth, bed, normal: 0, tangent: 0 });
const result = engine.faceFlux(rest(.75, .25), rest(.25, .75), .5);
assert.ok(Math.abs(result.mass) < 1e-14);
assert.ok(Math.abs(result.normalLeft - 9.81 * .75 ** 2 / 2) < 1e-14);
console.log("Faccia idraulica verificata anche in WebAssembly.");
