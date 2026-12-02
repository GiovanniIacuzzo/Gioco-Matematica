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
