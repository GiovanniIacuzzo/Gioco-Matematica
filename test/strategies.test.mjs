import { test } from "vitest";
import assert from "node:assert/strict";
import { valley } from "../src/content/valley.mjs";
import { scorecard } from "../tools/strategies.mjs";

for (const level of valley) test(`${level.name}: il giocatore matematico batte le strategie cieche`, () => {
  const scores = scorecard(level);
  for (const control of ["nulla", "subito", "vista"]) {
    assert.equal(scores[control].won, false, control);
  }
  assert.equal(scores.matematica.won, true, "matematica");
  assert.ok(scores.randomWins <= Math.floor(scores.trials / 8), `caso: ${scores.randomWins}/${scores.trials}`);
}, 35000);
