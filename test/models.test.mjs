import { test } from "vitest";
import assert from "node:assert/strict";
import { diffuse, gaussian } from "../src/core/model-lessons.mjs";
import { shallowWater } from "../src/core/saint-venant.mjs";
import { damCase, lakeCase, tankCase, verification, wallCase } from "../src/core/model-verification.mjs";
import { finiteDifferences, finiteElements, fittedMesh, stationaryVolumes } from "../src/core/elliptic.mjs";

test("Convergenza misurata: Eulero 0D, diffusione gaussiana 1D e fronte secco di Ritter", () => {
  const [ode, diffusion, dam, fem] = verification();
  assert.ok(ode.rows.at(-1).order > 0.95 && ode.rows.at(-1).order < 1.1);
  assert.ok(diffusion.rows.at(-1).order > 1.9 && diffusion.rows.at(-1).order < 2.1);
  assert.ok(fem.rows.at(-1).order > 1.9 && fem.rows.at(-1).order < 2.1);
  assert.ok(dam.rows.at(-1).order > 0.55 && dam.rows.at(-1).order < 1.05);
  assert.ok(dam.rows.at(-1).error < 0.08 && dam.rows.every((row) => Math.abs(row.massError) < 1e-12));
});

test("DF e VF 1D coincidono sulla maglia uniforme e rispettano il flusso nullo", () => {
  const options = { cells: 96, length: 8, diffusivity: 0.1, duration: 0.3, initial: (x) => gaussian(x, 0), barrier: 48 };
  const a = diffuse(options), b = diffuse({ ...options, method: "fd" });
  assert.ok(a.h.every((value, i) => Math.abs(value - b.h[i]) < 1e-12));
  assert.equal(tankCase(3).unstable, true);
  assert.match(damCase(80, { rows: 4, unsafe: true }).unstable, /instabile/);
});

test("Lago a riposo asciutto/bagnato su fondo irregolare resta in equilibrio 2D", () => {
  const state = lakeCase();
  assert.ok(state.error < 1e-14);
  assert.ok(state.momentum < 1e-14);
  assert.ok(Math.abs(state.massError) < 1e-13);
});

test("Manning, sorgente e parete parziale conservano la massa in 2D", () => {
  const model = shallowWater({ cols: 40, rows: 20, dx: 0.1, manning: 0.025,
    obstacles: [{ x: 2, y: 1, length: 1.3, width: 0.2, angle: -0.56 }],
    source: (i) => i === 402 ? 0.04 : 0 });
  const result = model.until(4);
  assert.ok(Math.abs(result.added - 0.0016) < 1e-12);
  assert.ok(Math.abs(result.massError) < 1e-13);
  assert.deepEqual(wallCase(0.6, true, 0.4), wallCase(0.6, true, 0.4));
  assert.notDeepEqual(wallCase(0.6, true, 0.4).depth, wallCase(0.6, false, 0.4).depth);
});

test("Una parete impermeabile da sponda a sponda non lascia passare acqua", () => {
  const model = shallowWater({ cols: 40, rows: 20, dx: 0.1,
    depth: Array.from({ length: 800 }, (_, i) => i % 40 < 20 ? 0.6 : 0),
    obstacles: [{ x: 2, y: 1, length: 2, width: 0.04, angle: Math.PI / 2 }] });
  const state = model.until(1);
  assert.ok(state.depth.every((h, i) => i % 40 < 20 || h === 0));
  assert.ok(Math.abs(state.massError) < 1e-13);
});

test("FEM P1: soluzione affine esatta e mesh conforme a un tronco obliquo", () => {
  const affine = finiteElements(fittedMesh(14, 7));
  assert.ok(affine.values.every((value, i) => Math.abs(value - (1 - affine.nodes[i][0] / 4)) < 1e-9));
  const log = { x: 2, y: 1, angle: 0.6, length: 1.55, width: 0.31 };
  const mesh = finiteElements(fittedMesh(16, 8, log));
  assert.ok(Math.abs(mesh.area - (8 - log.length * log.width)) < 1e-11);
  assert.ok(mesh.residual < 1e-8);
  assert.ok(finiteDifferences(16, 8, log).residual < 1e-8);
  assert.ok(stationaryVolumes(16, 8, log).residual < 1e-8);
  const fv = stationaryVolumes(12, 6);
  assert.ok(fv.values.every((value, i) => Math.abs(value - (1 - fv.nodes[i][0] / 4)) < 1e-8));
  assert.ok(mesh.nodes.some(([x, y]) => Math.abs(x * 4 - Math.round(x * 4)) > 1e-6 &&
    Math.abs(y * 4 - Math.round(y * 4)) > 1e-6));
});
