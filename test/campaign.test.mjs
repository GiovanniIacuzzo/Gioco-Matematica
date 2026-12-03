import assert from "node:assert/strict";
import test from "node:test";
import { campaign } from "../src/levels/campaign.mjs";
import { compileLevel } from "../src/core/level.mjs";
import { createSimulation, runSimulation } from "../src/core/simulation.mjs";
import { award, lesson, measures, number, vectorAt } from "../src/core/learning.mjs";
import { witnesses } from "../tools/witnesses.mjs";

test("Tutti i nove livelli e ciascuna delle tre stelle hanno una disposizione verificata", () => {
  assert.equal(campaign.length, 9);
  assert.equal(new Set(campaign.map(({ definition }) => JSON.stringify(definition.terrain))).size, 9);
  for (const card of campaign) {
    const level = compileLevel(card.definition);
    assert.equal(award(card, runSimulation(level), [])[0], false, card.id);
    const stars = [false, false, false];
    for (const logs of witnesses(card)) {
      const result = runSimulation(level, logs);
      assert.ok(Math.abs(result.balanceError) < 1e-9, card.id);
      award(card, result, logs, true).forEach((value, i) => { stars[i] ||= value; });
      const entry = lesson(card, result, { point: logs[0], log: logs[0], attempts: [result.score] });
      assert.ok(!/NaN|undefined/.test(entry.formula), card.id);
    }
    assert.deepEqual(stars, [true, true, true], card.id);
  }
});

test("I numeri si leggono in italiano e la formattazione elimina lo zero negativo", () => {
  assert.equal(number(404.999999), "405");
  assert.equal(number(138.000000012), "138");
  assert.equal(number(-0.02), "0");
  assert.equal(number(-0, 2), "0");
  assert.equal(number(9.125, 2), "9,13");
  assert.equal(number(-9.125, 2), "-9,13");
  assert.equal(number(NaN), "—");
});

test("Il grafico della portata usa il prelievo del passo e la sua somma dà il volume", () => {
  const level = compileLevel(campaign[0].definition);
  const simulation = createSimulation(level, witnesses(campaign[0])[0]);
  const sum = [0, 0];
  while (simulation.advance()) {
    simulation.snapshot().mills.forEach(({ rate }, i) => { sum[i] += level.step * rate; });
  }
  const result = simulation.snapshot();
  result.mills.forEach(({ volume }, i) => assert.ok(Math.abs(volume - sum[i]) < 1e-9));
  const { near, far, share } = measures(result);
  assert.equal(share, 100 * far / (near + far));
  const vector = vectorAt(result.spatial, level.source);
  assert.equal(vector.magnitude, Math.hypot(vector.x, vector.y));
});

test("Il ripristino delle mosse conserva geometria e vincoli", async () => {
  const { createGame } = await import("../src/core/game.mjs");
  const level = compileLevel(campaign[0].definition);
  const game = createGame(level);
  const [pose] = witnesses(campaign[0])[0];
  assert.equal(game.restorePlacement([pose]), "");
  assert.equal(game.restorePlacement([]), "");
  assert.equal(game.restorePlacement([pose]), "");
  assert.deepEqual(game.placement(), [pose]);
  game.start();
  assert.match(game.restorePlacement([]), /in corso/);
});
