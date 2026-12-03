import test from "node:test";
import assert from "node:assert/strict";
import { migrateProgress, progressVersion } from "../src/web/progress.mjs";

test("Migra le stelle e conserva Quaderno e tentativi validi", () => {
  const raw = { teacher: true, levels: { piano: { stars: [true, true, true], attempts: [1, null, 2],
    sheet: { formula: "P = 2", text: "Misura della prova" }, values: [1, 2, 3, 4], graph: [] } } };
  const migrated = migrateProgress(raw);
  assert.equal(migrated.schemaVersion, progressVersion);
  assert.deepEqual(migrated.levels.piano.stars, [true, true, false]);
  assert.deepEqual(migrated.levels.piano.attempts, [1, 2]);
  assert.deepEqual(migrated.levels.piano.sheet, raw.levels.piano.sheet);
  assert.deepEqual(migrateProgress(migrated), migrated);
  assert.equal(migrateProgress({ ...raw, rules: 2 }).levels.piano.stars[2], true);
});

test("Isola record e stagioni difettosi senza azzerare il resto", () => {
  const migrated = migrateProgress({ rules: 2, levels: { piano: null, pesi: {
    stars: [true, false, true], season: { used: -1 }, sheet: { formula: "P" } } },
  classroom: { code: "R1-M-SABBIA", config: { seed: "sabbia" }, teams: [{ name: "Riva", trials: [{ score: 2 }, null] }, null] } });
  assert.deepEqual(migrated.levels.piano, {});
  assert.deepEqual(migrated.levels.pesi, { stars: [true, false, true] });
  assert.deepEqual(migrated.classroom.teams[0].trials, [{ score: 2 }]);
});
