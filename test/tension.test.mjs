import assert from "node:assert/strict";
import test from "node:test";
import { campaign } from "../src/levels/campaign.mjs";
import { variantFor } from "../src/levels/variants.mjs";
import { compileLevel } from "../src/core/level.mjs";
import { createSimulation, runSimulation } from "../src/core/simulation.mjs";
import { award } from "../src/core/learning.mjs";
import { forecastFor, parseForecast, compareForecast, actualForecast } from "../src/core/forecast.mjs";
import { qualitative } from "../src/web/survey.mjs";
import { witnesses } from "../tools/witnesses.mjs";

test("Previsione, errore relativo con segno e risultato nullo", () => {
  assert.equal(parseForecast(" 12,5 ", "share"), 12.5);
  assert.equal(parseForecast("101", "share"), null);
  assert.equal(parseForecast("1e2", "score"), null);
  assert.equal(parseForecast(" ", "far"), null);
  assert.equal(parseForecast("-5", "score"), -5);
  assert.equal(compareForecast(forecastFor("pesi"), -9, -10).relative, 10);
  assert.equal(compareForecast(forecastFor("vettori"), 1, 0).relative, null);
  assert.equal(compareForecast(forecastFor("vettori"), 0, 0).good, true);
  assert.equal(actualForecast("peak", null, [{ farRate: 1 }, { farRate: 2 }]), 2);
});

test("Il sondaggio pubblica solo profondità e direzione qualitative entro la zona", () => {
  const level = compileLevel(campaign[0].definition);
  const dry = createSimulation(level).snapshot();
  const result = runSimulation(level);
  const hint = qualitative(dry, result, level.source);
  assert.equal(hint.score, dry.score);
  assert.ok(hint.spatial.depth.some((depth) => depth > 0));
  for (const [i, depth] of hint.spatial.depth.entries()) {
    if (!depth) continue;
    const { cols, cellSize } = hint.spatial;
    assert.ok(Math.hypot((i % cols + 0.5) * cellSize - level.source.x,
      (Math.floor(i / cols) + 0.5) * cellSize - level.source.y) <= 85);
    assert.ok([0.012, 0.052, 0.12].includes(depth));
  }
});

test("Pressione, piena, arresto della ruota e tracimazione sono deterministici e conservano l’acqua", () => {
  const scenarios = [[4, 250, 240, "flood"], [6, 120, null, "wheel"], [8, 120, null, "break"]];
  for (const [index, x, y, expected] of scenarios) {
    const level = compileLevel(campaign[index].definition);
    const logs = [{ ...level.log, x, y: y ?? level.source.y, angle: Math.PI / 2 }];
    const simulation = createSimulation(level, logs);
    while (simulation.advance()) assert.ok(Math.abs(simulation.snapshot().balanceError) < 1e-8);
    const state = simulation.snapshot();
    assert.deepEqual(runSimulation(level, logs), state);
    assert.ok(state.events.some(({ kind }) => kind === expected), expected);
    if (expected !== "break") assert.equal(state.failure.kind, expected);
    else {
      assert.ok(Math.abs(state.injected - 252) < 1e-8);
      assert.ok(state.events.some(({ kind, time }) => kind === "surge" && time === 6));
      assert.deepEqual(state.broken, [0]);
    }
  }
});

test("La prima variante trasforma geometria, soglie e soluzioni senza cambiare la difficoltà idraulica", () => {
  for (const card of campaign) {
    const variant = variantFor(card, 1);
    const level = compileLevel(variant.definition);
    assert.notDeepEqual(variant.definition.terrain, card.definition.terrain);
    const original = compileLevel(card.definition);
    const winning = witnesses(card).find((logs) => award(card, runSimulation(original, logs), logs)[0]);
    assert.ok(winning, card.id);
    const mapped = winning.map((log) => ({ ...log, y: original.height - log.y, angle: -log.angle }));
    const result = runSimulation(level, mapped);
    assert.ok(award(variant, result, mapped)[0], card.id);
    assert.ok(Math.abs(result.score - runSimulation(original, winning).score) < 1e-8, card.id);
  }
});

test("Il calcolo di gruppo usa esattamente i volumi arrotondati mostrati", async () => {
  const { groupProblem } = await import("../src/core/group-math.mjs");
  const task = groupProblem({ injected: 240, mills: [{ volume: 39.84 }, { volume: 18.24 }],
    enemies: [{ volume: 15.92 }], spilled: 3.13 });
  assert.ok(Math.abs(task.answer - 162.9) < 1e-8);
  assert.match(task.calculation, /162,9 u/);
});

test("La variante inerziale resta ripetibile, conserva acqua e cambia la serie delle portate", () => {
  const definition = campaign[0].definition;
  const level = compileLevel({ ...definition, hydraulics: { ...definition.hydraulics, inertia: 0.3, overtopDepth: 0.12 } });
  const logs = witnesses(campaign[0])[0];
  const simulation = createSimulation(level, logs);
  while (simulation.advance()) assert.ok(Math.abs(simulation.snapshot(false).balanceError) < 1e-8);
  const state = simulation.snapshot();
  assert.deepEqual(runSimulation(level, logs), state);
  assert.notDeepEqual(runSimulation(compileLevel(definition), logs).spatial.flowX, state.spatial.flowX);
});
