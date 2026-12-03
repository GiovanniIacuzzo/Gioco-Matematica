import { makeValley } from "../src/game/valley.mjs";
import { valley } from "../src/content/valley.mjs";
import { solutions, traverse } from "./valley-witnesses.mjs";
console.table(valley.flatMap((level) => [false,true].map((witness) => {
  const frame = traverse(makeValley, level, witness ? solutions[level.id] : null);
  return { luogo: level.name, intervento: witness, vinta: frame.result.won,
    secondi: frame.reading.time, livello: frame.reading.height.toFixed(3),
    litri: (Math.max(...frame.reading.water) * 1000).toFixed(2), residuo: frame.field.massError.toExponential(2) };
})));
