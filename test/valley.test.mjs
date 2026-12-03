import { test } from "vitest";
import assert from "node:assert/strict";
import { interval, makeValley, projectReading } from "../src/game/valley.mjs";
import { valley } from "../src/content/valley.mjs";
import { solutions, traverse } from "../tools/valley-witnesses.mjs";

for (const level of valley) test(`${level.name}: vittoria verificata, perdita e bilancio`, () => {
  const win = traverse(makeValley, level, solutions[level.id]);
  const loss = traverse(makeValley, level);
  assert.equal(win.result.won, true, win.result.reason);
  assert.equal(loss.result.won, false, loss.result.reason);
  for (const frame of [win, loss]) {
    assert.ok(Math.abs(frame.field.massError) < 1e-12);
    assert.ok(Math.abs(frame.field.exchanged.reduce((sum, value) => sum + value, 0) - frame.field.added) < 1e-12);
    assert.ok(frame.field.cflPeak <= .40000000001);
  }
});

test("Stesse azioni e stessi istanti danno gli stessi volumi e la stessa curva", () => {
  const level = valley[0], log = solutions.mill;
  assert.deepEqual(traverse(makeValley, level, log).history, traverse(makeValley, level, log).history);
});

test("Le aste leggono i punti effettivi. Le proiezioni usano due istanti e non modificano la realtà", () => {
  const match = makeValley(valley[1]);
  match.action("stakes", [[.3,.85],[3.25,1.45]]);
  const row = match.step().reading;
  assert.ok(row.stakes[0] > row.stakes[1]);
  const series = [0,1,2,3].map((i) => ({ time: i * interval, height: (i * interval) ** 2 }));
  const copy = structuredClone(series);
  const recent = projectReading(series, 1, interval);
  const distant = projectReading(series, 3, interval);
  assert.ok(recent.slope > distant.slope);
  assert.equal(recent.target, recent.start + interval * recent.slope);
  assert.deepEqual(series, copy);
});

test("Al salto di portata una finestra corta vede la riva prima della stima grossa", () => {
  const level = valley.find(({ id }) => id === "window");
  const state = makeValley(level);
  let frame = state.view();
  while (frame.reading.time < 2.5) frame = state.step();
  assert.ok(projectReading(frame.history, 1, 2.5).target > level.limit);
  assert.ok(projectReading(frame.history, 14, 2.5).target < level.limit);
  assert.equal(traverse(makeValley, level, { at: 2.75, kind: "gate" }).result.won, false);
});
