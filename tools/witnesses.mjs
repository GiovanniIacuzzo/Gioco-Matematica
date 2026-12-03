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
  if (module.id === "portata") return [one.placement, two.placement, [
    { ...module.definition.log, x: 466.657, y: 293.114, angle: 1.48298 },
    { ...module.definition.log, x: 551.775, y: 342.236, angle: 0.08973 }
  ]];
  return [one, two, three].filter((trial) => trial && trial.placement.length <= module.definition.maxLogs)
    .map(({ placement }) => placement);
}
