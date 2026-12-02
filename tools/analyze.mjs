import { compileLevel } from "../src/core/level.mjs";
import { runSimulation } from "../src/core/simulation.mjs";
import { firstLevel } from "../src/levels/first.mjs";

const level = compileLevel(firstLevel);
const log = (x, y, degrees) => ({ ...level.log, x, y, angle: degrees * Math.PI / 180 });
const scenarios = [
  ["Senza tronchi", []],
  ["(340, 258) a 90°", [log(340, 258, 90)]],
  ["(340, 258) a 0°", [log(340, 258, 0)]],
  ["(505, 150) a 90°", [log(505, 150, 90)]],
  ["(340, 258) e (505, 150) a 90°", [log(340, 258, 90), log(505, 150, 90)]]
];
const rounded = (value) => Number(value.toFixed(2));
console.table(scenarios.map(([tronchi, placement]) => {
  const result = runSimulation(level, placement);
  return {
    tronchi,
    ...Object.fromEntries(result.mills.map((mill) => [mill.label, rounded(mill.volume)])),
    presa: rounded(result.enemies[0].volume),
    residua: rounded(result.remaining),
    punti: rounded(result.score),
    errore_bilancio: Number(result.balanceError.toExponential(2))
  };
}));

const { generateChallenge } = await import("../src/levels/generated.mjs");
const seeds = process.argv.slice(2);
console.table((seeds.length ? seeds : ["ardesia", "ansa", "salice", "muschio"]).map((seed) => {
  const challenge = generateChallenge(seed);
  return {
    richiesto: seed,
    seed: challenge.seed,
    tentativo: challenge.attempt + 1,
    senza: rounded(challenge.baseline.score),
    uno: rounded(challenge.one.score),
    due: rounded(challenge.two.score),
    tre_provati: challenge.three ? rounded(challenge.three.score) : "—",
    budget: challenge.definition.maxLogs,
    obiettivo: challenge.target
  };
}));
