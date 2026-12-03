import { compileLevel } from "../core/level.mjs";
import { placementError } from "../core/geometry.mjs";
import { runSimulation } from "../core/simulation.mjs";
import { district, networkFor } from "./networks.mjs";
import { firstLevel } from "./first.mjs";

const attempts = 4;
const reserveSeed = "ardesia";

function randomFrom(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function terrainFor(seed) {
  const random = randomFrom(seed);
  const vary = (center, spread) => center + (random() * 2 - 1) * spread;
  const mirror = random() < 0.5;
  const point = (x, y, bed) => ({ x: Math.round(x), y: Math.round(mirror ? 460 - y : y), bed });
  const spring = point(vary(67, 9), vary(230, 29), 6.5);
  const fork = point(vary(219, 22), vary(234, 17), 5.4);
  const split = point(vary(407, 21), vary(140, 18), 4.1);
  const intake = point(vary(574, 26), vary(167, 15), 2.8);
  const bypass = point(vary(595, 25), vary(63, 12), 2.8);
  const near = point(vary(790, 18), vary(368, 17), 1.1);
  const far = point(vary(791, 18), vary(137, 17), 1);
  const terrain = [];
  function branch(from, to, radius, bend = 0) {
    const mid = {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2 + bend,
      bed: (from.bed + to.bed) / 2
    };
    terrain.push({ from, to: mid, radius }, { from: mid, to, radius: radius + vary(0, 3) });
    return [from, mid, to];
  }

  branch(spring, fork, vary(29, 3), vary(0, 15));
  const nearRoute = branch(fork, near, vary(31, 5), vary(0, 42));
  branch(fork, split, vary(29, 4), vary(0, 18));
  const intakeRoute = branch(split, intake, vary(25, 4), vary(0, 10));
  branch(split, bypass, vary(24, 4), vary(0, 12));
  const crossStart = { ...bypass, x: bypass.x - 31, bed: 3.16 };
  const crossEnd = { ...intake, x: intake.x + 7, bed: 2.64 };
  const crossRoute = branch(crossStart, crossEnd, vary(19, 3), vary(0, 7));
  const exitRoute = branch(intake, far, vary(26, 4), vary(0, 12));
  branch(bypass, far, vary(24, 4), vary(0, 17));

  const zones = [
    { route: nearRoute, at: [0.23, 0.37] },
    { route: intakeRoute, at: [0.44, 0.60] },
    { route: crossRoute, at: [0.40, 0.53] },
    { route: exitRoute, at: [0.52] }
  ];
  // Some streams have a third feeder from the wider arm to the intake.
  if (seed !== reserveSeed && random() < 0.45) {
    const [from, mid] = nearRoute;
    const takeoff = {
      x: from.x + (mid.x - from.x) * 0.87,
      y: from.y + (mid.y - from.y) * 0.87,
      bed: from.bed + (mid.bed - from.bed) * 0.87
    };
    const feeder = branch(takeoff, intake, vary(21, 3), vary(0, 15));
    zones.push({ route: feeder, at: [0.31, 0.55] });
  }

  return {
    definition: {
      ...firstLevel,
      source: { ...firstLevel.source, ...spring },
      terrain,
      outlets: firstLevel.outlets.map((outlet, i) => ({ ...outlet, ...[near, far, intake][i] }))
    },
    zones
  };
}

function sample({ route, at }, log) {
  return at.flatMap((t) => {
    const [from, to] = t < 0.5 ? route : route.slice(1);
    const local = t * 2 % 1;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = Math.atan2(dy, dx) + Math.PI / 2;
    return [[0, 0], [9, 0.48], [-9, -0.48]].map(([offset, tilt]) => ({
      ...log, angle: angle + tilt,
      x: from.x + local * dx + Math.cos(angle) * offset,
      y: from.y + local * dy + Math.sin(angle) * offset
    }));
  });
}

function calibrate({ definition, zones }) {
  const level = compileLevel({ ...definition, maxLogs: 3 });
  const baseline = runSimulation(level);
  if (baseline.mills.some(({ volume }) => volume < 2)) return null;

  function evaluate(placement) {
    if (placementError(level, placement)) return null;
    const state = runSimulation(level, placement);
    if (level.outlets.some(({ id, minimumVolume }) => minimumVolume &&
        state.mills.find((mill) => mill.id === id)?.volume < minimumVolume)) return null;
    return { placement, score: state.score };
  }

  const rank = (a, b) => b.score - a.score;
  const groups = zones.map((zone, index) => sample(zone, level.log).map((log) => evaluate([log]))
    .filter(Boolean).sort(rank).slice(0, 2).map((entry) => ({ ...entry, zone: index })));
  if (groups.filter((group) => group.length).length < 2) return null;
  const [one] = groups.flat().sort(rank);
  const pairs = [];
  for (const [i, group] of groups.entries()) {
    for (const first of group) {
      for (const other of groups.slice(i + 1).flat()) {
        const pair = evaluate([...first.placement, ...other.placement]);
        if (pair) pairs.push({ ...pair, zones: [first.zone, other.zone] });
      }
    }
  }
  const [two] = pairs.sort(rank);
  if (!two || one.score - baseline.score < 9 || two.score - one.score < 5 ||
      two.score - baseline.score < 20) return null;

  const triples = pairs.slice(0, 3).flatMap(({ placement, zones: occupied }) => groups.flat()
    .filter(({ zone }) => !occupied.includes(zone))
    .map(({ placement: [log] }) => evaluate([...placement, log])).filter(Boolean));
  const [three] = triples.sort(rank);
  const maxLogs = three && three.score - two.score >= 10 ? 3 : 2;
  const best = maxLogs === 3 ? three : two;
  const target = Math.floor(baseline.score + (best.score - baseline.score) * (maxLogs === 3 ? 0.8 : 0.72));
  return { definition: { ...definition, maxLogs }, baseline, target, one, two, three: three ?? null };
}

export function generateChallenge(requestedSeed) {
  const seed = String(requestedSeed).trim();
  if (!seed || seed.length > 64) throw new RangeError("Inserisci un seed da 1 a 64 caratteri.");
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = attempt === 0 ? seed : seed + "~" + attempt;
    const challenge = calibrate(terrainFor(candidate));
    if (challenge) return { ...challenge, seed, attempt };
  }
  const challenge = calibrate(terrainFor(reserveSeed));
  if (!challenge) throw new Error("La mappa di riserva non è valida.");
  return { ...challenge, seed: reserveSeed, attempt: 0 };
}

export function seededDefinition(seed, attempt, maxLogs) {
  const candidate = attempt === 0 ? seed : seed + "~" + attempt;
  return { ...terrainFor(candidate).definition, maxLogs };
}

export function generateNetworkChallenge(requestedSeed, difficulty = "media") {
  const seed = String(requestedSeed).trim();
  if (!seed || seed.length > 64) throw new RangeError("Inserisci un seed da 1 a 64 caratteri.");
  const shapes = ["isola", "stagno", "affluente", "ansa-lunga"];
  const random = randomFrom(seed);
  const preferred = Math.floor(random() * shapes.length);
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const shape = shapes[(preferred + attempt) % shapes.length];
    const draft = terrainFor(attempt ? seed + "~" + attempt : seed);
    const fork = draft.definition.terrain[1].to;
    const forbidden = [{ x: fork.x - 28, y: fork.y + 11, radius: 12, label: "ponte" }];
    let definition = networkFor({ ...draft.definition, width: 1000, height: 480, forbidden }, shape,
      Math.round(random() * 14) - 7);
    if (difficulty === "alta") definition = district({ ...definition,
      hydraulics: { ...definition.hydraulics, inertia: 0.18, overtopDepth: 0.30 },
      bedTexture: { seed: Math.round(random() * 2147483647), scale: 46, amplitude: 0.045 }
    }, preferred % 2 === 0 && attempt < 2);
    definition.outlets = definition.outlets.map((outlet, index) => outlet.kind === "mill"
      ? { ...outlet, minimumVolume: index === 1 ? 2 : 1 } : outlet);
    const result = calibrate({ ...draft, definition });
    if (result) {
      const best = result.definition.maxLogs === 3 ? result.three : result.two;
      const target = difficulty === "alta" ? Math.floor(result.baseline.score + 0.90 * (best.score - result.baseline.score)) : result.target;
      return { ...result, target, seed, attempt, shape, difficulty };
    }
  }
  const reserve = difficulty === "alta" ? "ghiaia" : "sabbia";
  if (seed !== reserve) return generateNetworkChallenge(reserve, difficulty);
  if (difficulty === "alta") return generateNetworkChallenge("sabbia");
  return generateChallenge(reserveSeed);
}
