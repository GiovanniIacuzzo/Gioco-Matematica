import test from "node:test";
import assert from "node:assert/strict";
import { challengeCode, readChallengeCode, standings, teamsFrom } from "../src/core/classroom.mjs";

test("Il codice può essere ricopiato su un altro dispositivo e conserva seed e condizioni", () => {
  const code = challengeCode("rovere-15", "alta");
  assert.deepEqual(readChallengeCode(code), { seed: "rovere-15", difficulty: "alta" });
  assert.equal(readChallengeCode("rovere-15"), null);
});

test("La classifica ordina prima i traguardi, poi il punteggio e l’errore", () => {
  const teams = teamsFrom("Riva\nArgine\nIsola");
  teams[0].trials = [{ score: 60, won: true, error: 4 }];
  teams[1].trials = [{ score: 95, won: false, error: 1 }];
  teams[2].trials = [{ score: 60, won: true, error: 3 }];
  assert.deepEqual(standings(teams).map(({ name }) => name), ["Isola", "Riva", "Argine"]);
});
