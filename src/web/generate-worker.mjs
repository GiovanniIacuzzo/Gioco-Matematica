import { generateNetworkChallenge } from "../levels/generated.mjs";

self.addEventListener("message", ({ data: { seed, difficulty } }) => {
  try {
    const challenge = generateNetworkChallenge(seed, difficulty);
    const { definition, target, difficulty: acceptedDifficulty, seed: acceptedSeed } = challenge;
    const best = definition.maxLogs === 3 ? challenge.three : challenge.two;
    self.postMessage({ definition, target, high: Math.floor(best.score), difficulty: acceptedDifficulty, seed: acceptedSeed });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
});
