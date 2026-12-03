import content from "./valley.json" with { type: "json" };
import canal from "./canale.json" with { type: "json" };
import fork from "./biforcazione.json" with { type: "json" };
import basin from "./bacino.json" with { type: "json" };

const maps = { canale: canal, biforcazione: fork, bacino: basin };
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const positive = (n) => finite(n) && n > 0;
const point = (p) => Array.isArray(p) && p.length === 2 && p.every(finite);
const termSizes = { constant: [2], pulse: [4], ramp: [5, 6], gaussian: [4] };

function validateMap(name, map) {
  const cols = map.bed[0]?.length;
  if (!positive(map.cellWidthM) || !positive(map.unitsPerMetre) || !cols ||
      map.initialDepth.length !== map.bed.length ||
      [...map.bed, ...map.initialDepth].some((row) => row.length !== cols || !row.every(Number.isSafeInteger)) ||
      map.initialDepth.some((row) => row.some((value) => value < 0))) {
    throw new Error(`Griglia non valida: ${name}`);
  }
}

export function validateLevels(levels) {
  if (!Array.isArray(levels) || !levels.length) throw new Error("Nessun livello configurato.");
  const ids = new Set();
  for (const level of levels) {
    const { id, map, name, goal, cue, hint, learned, duration, hydrograph, inletYM, structures, objectives, teaching, limit } = level;
    const validTerm = ([kind, ...values]) =>
      termSizes[kind]?.includes(values.length + 1) && values.every(finite) && values[0] >= 0 &&
      (kind !== "pulse" || values[2] > values[1]) &&
      (kind !== "ramp" || values[2] > 0 && values[3] > 0) &&
      (kind !== "gaussian" || values[2] > 0);
    const validObjective = (objective) => {
      if (["reserve", "delivered", "mill"].includes(objective.kind)) return positive(objective.minimumM3);
      if (objective.kind === "finalLevel") return positive(objective.maximumM);
      return objective.kind === "timedDrain" && positive(objective.minimumM) && positive(objective.maximumRiseMps);
    };
    if (!/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id) || !Object.hasOwn(maps, map) ||
        ![name, goal, cue, hint, learned].every((v) => typeof v === "string" && v.length > 0) ||
        ![1, 2].includes(level.chapter) || !positive(duration) || !finite(inletYM) ||
        !Array.isArray(hydrograph) || !hydrograph.length || !hydrograph.every(validTerm) ||
        !structures || !teaching || !Array.isArray(objectives) || !objectives.every(validObjective) ||
        (structures.mill && (!point(structures.mill.at) || !positive(structures.mill.radiusM) || !positive(structures.mill.ratePerS))) ||
        (structures.fields && (!structures.fields.at.every(point) || !positive(structures.fields.radiusM) || !positive(structures.fields.ratePerS))) ||
        (limit !== undefined && !positive(limit))) {
      throw new Error(`Livello non valido: ${id}`);
    }
    ids.add(id);
  }
  return levels;
}

Object.entries(maps).forEach(([name, map]) => validateMap(name, map));

export function heightmap(name) {
  const { bed, initialDepth, cellWidthM, unitsPerMetre } = maps[name];
  const decode = (matrix) => Float64Array.from(matrix.flat(), (value) => value / unitsPerMetre);
  return { cols: bed[0].length, rows: bed.length, dx: cellWidthM, bed: decode(bed), depth: decode(initialDepth) };
}

export const valley = validateLevels(content).map((level) => ({
  ...level,
  reserve: level.objectives.find(({ kind }) => kind === "reserve")?.minimumM3,
  flour: level.objectives.find(({ kind }) => kind === "mill")?.minimumM3,
  target: level.objectives.find(({ kind }) => kind === "delivered")?.minimumM3
}));
