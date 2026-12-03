import { valley } from "../src/content/valley.mjs";
import { scorecard } from "./strategies.mjs";

console.table(valley.map((level) => {
  const { nulla, subito, vista, matematica, randomWins, trials } = scorecard(level);
  return { luogo: level.name, nulla: nulla.won, subito: subito.won, vista: vista.won,
    caso: `${randomWins}/${trials}`, matematica: matematica.won, intervento_s: matematica.at };
}));
