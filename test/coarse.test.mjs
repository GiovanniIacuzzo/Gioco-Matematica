import { test } from "vitest";
import assert from "node:assert/strict";
import { valley } from "../src/content/valley.mjs";
import { forecastAt, projectReading } from "../src/game/forecast.mjs";
import { makeValley } from "../src/game/valley.mjs";
import { coarsen, spatialPreview } from "../src/sim/coarse.mjs";

test("La media a blocchi conserva volume e quantità di moto", () => {
  const values = Float64Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
  const field = { cols: 4, rows: 2, bed: values, depth: values, momentumX: values, momentumY: values };
  const lower = coarsen(field);
  for (const axis of ["depth", "momentumX", "momentumY"]) {
    assert.equal(lower[axis].reduce((a,b) => a+b, 0) * 4, values.reduce((a,b) => a+b, 0));
  }
});

test("Il modello spaziale risolve il futuro senza modificare la Realtà", () => {
  const level = valley.find((card) => card.teaching.forecast === "recent");
  const session = makeValley(level);
  for (let i = 0; i < 16; i += 1) session.step();
  const actual = session.view();
  const frozen = structuredClone(actual.field);
  const closed = spatialPreview(actual.field, level, { gate: false, release: false, irrigation: -1 }, 1.5);
  const open = spatialPreview(actual.field, level, { gate: true, release: false, irrigation: -1 }, 1.5);
  assert.deepEqual(actual.field, frozen);
  assert.equal(closed.field.cols, actual.field.cols / 2);
  assert.equal(closed.field.rows, actual.field.rows / 2);
  assert.ok(Math.abs(closed.field.massError) < 1e-12);
  assert.ok(Math.abs(open.field.massError) < 1e-12);
  assert.ok(open.etaM > closed.etaM);
});

test("Il piano del modello segue esattamente la stessa retta del grafico", () => {
  const result = projectReading([{ time: 0, height: .2 }, { time: 2, height: .4 }], 1, 3);
  assert.equal(forecastAt(result, result.time), result.start);
  assert.equal(forecastAt(result, result.until), result.target);
});
