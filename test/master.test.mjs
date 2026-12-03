import test from "node:test";
import assert from "node:assert/strict";
import { customCard, hashPin, levelSettings, moveFixture, resetMaster, masterSettings } from "../src/core/master.mjs";
import { migrateProgress } from "../src/web/progress.mjs";
import { campaign } from "../src/levels/campaign.mjs";

test("Spostare la sorgente conserva raccordi, coordinate e copie incorrotte", () => {
  const { definition } = campaign[0];
  const moved = moveFixture(definition, "source", 92, 250);
  const card = customCard({ id: "custom-prova", name: "Prova", definition: moved, target: 60 });
  assert.equal(card.definition.source.x, 92);
  assert.equal(card.definition.terrain[0].from.x, 92);
  assert.equal(definition.source.x, 65);
  const migrated = migrateProgress({ master: { custom: [card], levels: { "custom-prova": { days: 7 } } }, levels: {} });
  assert.deepEqual(migrated.master.custom[0].definition.source, card.definition.source);
  assert.equal(migrated.master.levels["custom-prova"].days, 7);
});

test("Il ripristino dei progressi preserva le schede e quello del Quaderno preserva le stelle", () => {
  const state = { levels: { piano: { stars: [true], sheet: { formula: "P" } } }, master: masterSettings(null) };
  resetMaster(state, "book");
  assert.deepEqual(state.levels.piano, { stars: [true] });
  state.levels.piano.sheet = { formula: "P" };
  resetMaster(state, "progress");
  assert.deepEqual(state.levels.piano, { sheet: { formula: "P" } });
});

test("Il PIN personalizzato è salvabile come impronta e le opzioni sono limitate", async () => {
  assert.match(await hashPin("2468"), /^[a-f0-9]{64}$/);
  assert.notEqual(await hashPin("2468"), await hashPin("2469"));
  await assert.rejects(() => hashPin("xx"));
  assert.equal(levelSettings({ days: 200 }).days, 3);
  assert.equal(levelSettings({ tolerance: 0 }).tolerance, 0);
});
