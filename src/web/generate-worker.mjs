import { generateChallenge } from "../levels/generated.mjs";

self.addEventListener("message", ({ data: seed }) => {
  try {
    const { definition, baseline, target, seed: acceptedSeed } = generateChallenge(seed);
    self.postMessage({ definition, baseline, target, seed: acceptedSeed });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
});
