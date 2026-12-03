import test from "node:test";
import assert from "node:assert/strict";
import { journey, journeyChapters, modelCycle } from "../src/levels/journey.mjs";
import { project, calibration } from "../src/core/project.mjs";
import { answerMatches } from "../src/web/journey.mjs";

test("Il viaggio copre sei capitoli e ha una risposta univoca in ogni variante", () => {
  assert.equal(new Set(journey.map(({ id }) => id)).size, journey.length);
  assert.equal(new Set(journey.map(({ chapter }) => chapter)).size, journeyChapters.length);
  for (const card of journey) {
    assert.ok(modelCycle[card.stage]);
    for (let variant = 0; variant < 4; variant += 1) {
      const problem = card.describe(variant);
      assert.equal(problem.hints.length, 3);
      if (!problem.response) {
        assert.equal(problem.experiment, "calibration");
        continue;
      }
      const { response } = problem;
      assert.ok(answerMatches(response, response.answer));
      if (response.options) assert.equal(response.options.filter((_, i) => answerMatches(response, i)).length, 1);
      else assert.equal(answerMatches(response, response.answer + response.tolerance * 2 + 0.001), false);
    }
  }
});

test("Ogni variante del progetto ha una difesa realizzabile; senza tronco il villaggio supera il limite", () => {
  for (let variant = 0; variant < 4; variant += 1) {
    const fit = calibration(variant);
    const plain = project(null, { variant });
    const good = project({ x: 2, y: 1, angle: Math.PI / 2 }, { variant, conductivity: fit.best.conductivity });
    assert.ok(plain.actual > plain.limit);
    assert.ok(good.actual <= good.limit);
    assert.ok(Math.abs(good.actual - good.estimate) <= 0.025);
    assert.ok(Math.abs(good.massError) < 1e-12);
  }
});
