import assert from "node:assert/strict";
import test from "node:test";
import { compileLevel } from "../src/core/level.mjs";
import { runSimulation } from "../src/core/simulation.mjs";
import { generateChallenge } from "../src/levels/generated.mjs";

test("I seed producono geometrie diverse e una sfida ripetibile, anche dopo uno scarto", () => {
  const first = generateChallenge("ardesia");
  const second = generateChallenge("salice");
  assert.notDeepEqual(first.definition.terrain, second.definition.terrain);
  assert.notDeepEqual(first.definition.outlets, second.definition.outlets);
  assert.ok(second.attempt > 0);
  assert.deepEqual(second, generateChallenge(second.seed));
  assert.throws(() => generateChallenge(" "), RangeError);
});

test("Ogni budget ha un obiettivo verificato e il terzo tronco dà un vantaggio misurabile", () => {
  for (const [seed, budget] of [["ardesia", 2], ["ansa", 3], ["muschio", 2]]) {
    const challenge = generateChallenge(seed);
    const { baseline, definition, one, two, three, target } = challenge;
    const level = compileLevel(definition);
    assert.equal(level.maxLogs, budget);
    assert.ok(baseline.mills.every(({ volume }) => volume >= 2));
    assert.ok(one.score >= baseline.score + 9 && two.score >= one.score + 5);
    assert.equal(one.placement.length, 1);
    assert.equal(two.placement.length, 2);
    assert.ok(target > baseline.score);
    const winning = budget === 3 ? three : two;
    if (budget === 3) {
      assert.equal(three.placement.length, 3);
      assert.ok(three.score >= two.score + 10);
    } else {
      assert.ok(!three || three.score - two.score < 10);
    }
    for (const trial of [one, two, winning]) {
      const result = runSimulation(level, trial.placement);
      assert.equal(result.score, trial.score);
      assert.ok(Math.abs(result.balanceError) < 1e-9);
      assert.ok([...result.mills, ...result.enemies].every(({ rate }) => rate >= 0));
    }
    assert.ok(winning.score >= target);
    if (seed === "ardesia") assert.ok(one.score >= target);
  }
});

test("Quando tutti i tentativi falliscono, il seed mostrato ricrea la riserva verificata", () => {
  const fallback = generateChallenge("riserva-22");
  assert.notEqual(fallback.seed, "riserva-22");
  assert.deepEqual(fallback, generateChallenge(fallback.seed));
  assert.ok(fallback.two.score >= fallback.target);
});

test("Sfida libera crea grafi distinti, rispetta le zone interdette e conserva l’acqua con due sorgenti", async () => {
  const { generateNetworkChallenge } = await import("../src/levels/generated.mjs");
  const { placementError } = await import("../src/core/geometry.mjs");
  const island = generateNetworkChallenge("sabbia");
  const tributary = generateNetworkChallenge("ghiaia");
  assert.notEqual(island.shape, tributary.shape);
  assert.deepEqual(tributary, generateNetworkChallenge("ghiaia"));
  for (const challenge of [island, tributary]) {
    const level = compileLevel(challenge.definition);
    const zone = level.forbidden[0];
    assert.match(placementError(level, [{ ...level.log, x: zone.x, y: zone.y }]), /interdetta/);
    const best = level.maxLogs === 3 ? challenge.three : challenge.two;
    const state = runSimulation(level, best.placement);
    assert.ok(state.score >= challenge.target);
    assert.ok(Math.abs(state.balanceError) < 1e-8);
  }
  assert.equal(compileLevel(tributary.definition).sources.length, 2);
});

test("La rete alta può avere quattro mulini, tre prese, quote coerenti e una soluzione verificata", async () => {
  const { generateNetworkChallenge } = await import("../src/levels/generated.mjs");
  const challenge = generateNetworkChallenge("ghiaia", "alta");
  const level = compileLevel(challenge.definition);
  assert.equal(challenge.difficulty, "alta");
  assert.equal(level.outlets.filter(({ kind }) => kind === "mill").length, 4);
  assert.equal(level.outlets.filter(({ kind }) => kind === "capture").length, 3);
  assert.ok(level.bedTexture.amplitude > 0);
  const witness = (level.maxLogs === 3 ? challenge.three : challenge.two).placement;
  const state = runSimulation(level, witness);
  assert.ok(state.score >= challenge.target);
  assert.ok(Math.abs(state.balanceError) < 1e-8);
});
