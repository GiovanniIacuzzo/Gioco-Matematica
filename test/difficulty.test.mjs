import test from "node:test";
import { campaign } from "../src/levels/campaign.mjs";
import { profile, validateProfile } from "../tools/difficulty.mjs";

test("Le campagne restano vincibili e nelle fasce di difficoltà misurate", () => {
  for (const card of campaign) validateProfile(card, profile(card));
});
