import { generateChallenge } from "../src/levels/generated.mjs";

const seeds = {
  vettori: "ardesia", percentuali: "quarzo", bilancio: "muschio",
  pesi: "ghiaia", portata: "quarzo", accumulo: "ardesia", ottimo: "ansa"
};
const cache = new Map();

export function witnesses(module) {
  if (!seeds[module.id]) {
    const log = { ...module.definition.log, x: 505, y: 150 };
    return [[{ ...log, angle: Math.PI / 2 }], [{ ...log, angle: 2 * Math.PI / 3 }]];
  }
  const seed = seeds[module.id];
  if (!cache.has(seed)) cache.set(seed, generateChallenge(seed));
  const { one, two, three } = cache.get(seed);
  return [one, two, three].filter((trial) => trial && trial.placement.length <= module.definition.maxLogs)
    .map(({ placement }) => placement);
}
