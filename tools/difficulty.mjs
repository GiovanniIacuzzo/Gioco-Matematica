import { pathToFileURL } from "node:url";
import { campaign } from "../src/levels/campaign.mjs";
import { compileLevel } from "../src/core/level.mjs";
import { runSimulation } from "../src/core/simulation.mjs";
import { placementError } from "../src/core/geometry.mjs";
import { forecastFor } from "../src/core/forecast.mjs";
import { award } from "../src/core/learning.mjs";
import { witnesses } from "./witnesses.mjs";

function randomFrom(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

export function profile(card) {
  const level = compileLevel(card.definition);
  const random = randomFrom(7417 + campaign.findIndex(({ id }) => id === card.id) * 3137);
  const { grid: { bed, cols }, cellSize, log } = level;
  const wet = bed.flatMap((height, i) => height === null ? [] : [{
    x: (i % cols + 0.5) * cellSize, y: (Math.floor(i / cols) + 0.5) * cellSize
  }]);
  const vicinity = card.marker ? wet.filter(({ x, y }) =>
    Math.hypot(x - card.marker.x, y - card.marker.y) < (card.id === "piano" ? 45 : 38)) : wet;
  const pick = (items) => items[Math.floor(random() * items.length)];
  const perturb = (scale) => (2 * random() - 1) * scale;

  function randomPose(points, angle = 0, spread = Math.PI / 2) {
    const { x, y } = pick(points);
    return { ...log, x: x + perturb(5), y: y + perturb(5), angle: angle + perturb(spread) };
  }

  function arrangement(points, count, angle, spread) {
    const logs = [];
    for (let i = 0; i < 80 && logs.length < count; i += 1) {
      const pose = randomPose(points, angle, spread);
      if (!placementError(level, [...logs, pose])) logs.push(pose);
    }
    return logs;
  }

  function evaluate(logs) {
    const result = runSimulation(level, logs);
    return { logs, score: result.score, won: award(card, result, logs)[0] };
  }

  const trials = 128;
  let randomWins = 0;
  let best = null;
  function keep(entry) {
    if (entry.won && (!best || entry.score > best.score)) best = entry;
  }
  for (const logs of witnesses(card)) keep(evaluate(logs));
  for (let i = 0; i < trials; i += 1) {
    const entry = evaluate(arrangement(vicinity, 1 + Math.floor(random() * level.maxLogs)));
    if (entry.won) randomWins += 1;
    keep(entry);
  }

  for (let i = 0; best && i < 75; i += 1) {
    const start = best.logs;
    const index = Math.floor(random() * start.length);
    const scale = 1 - i / 100;
    const logs = start.map((pose, pos) => pos === index ? {
      ...pose, x: pose.x + perturb(28 * scale), y: pose.y + perturb(22 * scale), angle: pose.angle + perturb(0.65 * scale)
    } : pose);
    if (!placementError(level, logs)) keep(evaluate(logs));
  }

  const intake = level.outlets.find((outlet) => outlet.kind === "capture");
  const upstream = vicinity.filter(({ x, y }) =>
    x < intake.x - 25 && x > intake.x - 175 && Math.abs(y - intake.y) < 70);
  const botPoints = upstream.length ? upstream : vicinity;
  const approaches = level.terrain.filter(({ from, to }) =>
    Math.hypot(to.x - intake.x, to.y - intake.y) < 27 && Math.hypot(from.x - to.x, from.y - to.y) > 30);
  function inferredPlacement() {
    if (card.marker || approaches.length < 2) return arrangement(botPoints, level.maxLogs, Math.PI / 2, 0.65);
    const logs = [];
    const routes = [...approaches];
    while (routes.length && logs.length < level.maxLogs) {
      const reach = routes.splice(Math.floor(random() * routes.length), 1)[0];
      const prior = level.terrain.find(({ to }) => to.x === reach.from.x && to.y === reach.from.y);
      const from = prior?.from ?? reach.from;
      const to = reach.to;
      const fraction = 0.49 + perturb(0.18);
      const angle = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2 + perturb(0.34);
      const pose = {
        ...log, angle,
        x: from.x + fraction * (to.x - from.x) + perturb(11),
        y: from.y + fraction * (to.y - from.y) + perturb(11)
      };
      if (!placementError(level, [...logs, pose])) logs.push(pose);
    }
    return logs;
  }

  const groups = 24;
  let botWins = 0;
  for (let group = 0; group < groups; group += 1) {
    const setup = inferredPlacement();
    for (let day = 0; day < 3; day += 1) {
      const logs = setup.map((pose, index) => ({
        ...pose, x: pose.x + day * (index % 2 ? 8 : -8),
        angle: pose.angle + day * (index % 2 ? 0.17 : -0.17)
      }));
      if (!placementError(level, logs) && evaluate(logs).won) {
        botWins += 1;
        break;
      }
    }
  }

  return { id: card.id, best: best?.score ?? null, witness: best?.logs ?? [], randomWins, trials, botWins, groups };
}

export function validateProfile(card, result) {
  const ratio = result.randomWins / result.trials;
  const position = campaign.findIndex(({ id }) => id === card.id);
  if (!Number.isFinite(result.best)) throw new Error(`${card.id}: nessuna vittoria verificata.`);
  if (position < 2 && (ratio < 0.15 || ratio > 0.25)) {
    throw new Error(`${card.id}: vittorie casuali fuori dalla fascia iniziale 15–25%.`);
  }
  if (position >= 2 && position < 6 && ratio > 0.12) {
    throw new Error(`${card.id}: più del 12% di vittorie casuali nella fascia intermedia.`);
  }
  if (position >= 6 && (ratio >= 0.01 || card.target / result.best < 0.85 || card.target / result.best > 0.95)) {
    throw new Error(`${card.id}: fascia finale fuori dai limiti (<1% casuale, obiettivo all’85–95% del miglior risultato trovato).`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = campaign.map((card) => {
    const result = profile(card);
    validateProfile(card, result);
    return result;
  });
  if (process.argv.includes("--markdown")) {
    console.log(`# Difficoltà misurata
Le percentuali sono osservazioni su un campione deterministico, non probabilità teoriche. La colonna casuale usa 128 disposizioni valide campionate sul letto, con un numero variabile di tronchi. Nei primi due livelli il campione si limita alla zona indicata dalla consegna. Il bot usa la forma dei rami e al massimo tre tentativi per gruppo, senza leggere il punteggio. Il risolutore confronta le disposizioni casuali, i testimoni calibrati e 75 perturbazioni locali. Il suo record è un limite inferiore all’ottimo globale.

| Livello e concetto | Calcolo o previsione | Come si perde la giornata | Migliore trovato | Vittorie casuali | Vittorie del bot |
|---|---|---|---:|---:|---:|`);
    for (const [i, entry] of results.entries()) {
      const card = campaign[i];
      const { best, randomWins, trials, botWins, groups } = entry;
      const risk = card.definition.hazards;
      const loss = [`sotto ${card.target} pt`];
      if (card.angleTask) loss.push("proiezione sotto 50 u");
      if (card.positionTolerance) loss.push("fuori dalla zona delle coordinate");
      if (card.minimum?.kind === "share") loss.push("quota fuori dal 29–36%");
      if (card.minimum?.kind === "far") loss.push(`meno di ${card.minimum.value} u al lontano`);
      if (card.captureLimit !== undefined) loss.push(`oltre ${card.captureLimit} u alla presa`);
      if (risk?.flood) loss.push("esondazione del campo");
      if (risk?.wheel) loss.push("ruota ferma per 2 s");
      console.log(`| ${i + 1}. ${card.name} · ${card.concept} | ${forecastFor(card.id).question} | ${loss.join(", ")} | ${best.toFixed(2).replace(".", ",")} | ${(100 * randomWins / trials).toFixed(2).replace(".", ",")}% | ${(100 * botWins / groups).toFixed(2).replace(".", ",")}% |`);
    }
  } else console.table(results.map(({ id, best, randomWins, trials, botWins, groups }) => ({
    livello: id, "migliore vincente": best?.toFixed(2), casuale: `${(100 * randomWins / trials).toFixed(2)}%`,
    "bot (3 giornate)": `${(100 * botWins / groups).toFixed(2)}%`
  })));
}
