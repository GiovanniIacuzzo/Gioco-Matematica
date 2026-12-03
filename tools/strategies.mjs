import { makeValley, interval } from "../src/game/valley.mjs";
import { projectReading } from "../src/game/forecast.mjs";

const tool = (level) => level.structures.log ? "log" : level.structures.fields ? "field"
  : level.structures.inletGate ? "gate" : "drain";

function generator(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let u = Math.imul(seed ^ seed >>> 15, seed | 1);
    u ^= u + Math.imul(u ^ u >>> 7, u | 61);
    return ((u ^ u >>> 14) >>> 0) / 2 ** 32;
  };
}

function randomMove(level, random) {
  const kind = tool(level);
  if (kind === "log") return {
    at: 0, kind, value: { x: .46 + random() * 3.08, y: .46 + random() * 1.08,
      angle: random() * Math.PI, length: .78, width: .12 }
  };
  return { kind, at: Math.floor(random() * level.duration / interval) * interval,
    value: kind === "field" ? Number(random() >= .5) : undefined };
}

function millMove(level, frame) {
  const { field } = frame;
  const [wheelX, wheelY] = level.structures.mill.at;
  const x = wheelX + .33;
  const col = Math.min(field.cols - 1, Math.floor(x * field.cols / 4));
  let deepest = 0, y = 0;
  for (let j = 0; j < field.rows; j += 1) {
    const centre = (j + .5) * 2 / field.rows;
    const h = field.depth[j * field.cols + col];
    if (centre < wheelY - .25 && h > deepest) { deepest = h; y = centre; }
  }
  return { kind: "log", value: { x, y, angle: Math.PI / 2, length: .78, width: .12 } };
}

function mathematical(level, frame) {
  const kind = tool(level);
  if (kind === "log") return millMove(level, frame);
  const reading = frame.reading;
  if (kind === "field") {
    const current = reading.stakes;
    const older = frame.history.at(-3)?.stakes;
    if (current.length !== 2 || older?.length !== 2) return null;
    const slopeA = (current[0] - older[0]) / (2 * interval);
    const slopeB = (current[1] - older[1]) / (2 * interval);
    const value = Number(slopeB > slopeA);
    return current[value] > .11 && Math.max(slopeA, slopeB) > .05 ? { kind, value } : null;
  }
  const estimate = projectReading(frame.history, 2, 1);
  if (!estimate || estimate.slope <= 0.) return null;
  const peak = level.objectives.find(({ kind }) => kind === "timedDrain");
  if (peak) {
    if (reading.height < peak.minimumM || frame.history.length < 6) return null;
    const old = projectReading(frame.history.slice(0, -2), 2, 1);
    const deceleration = (old.slope - estimate.slope) / (2 * interval);
    return deceleration > 0 && estimate.slope / deceleration <= level.structures.drain.delayS + interval
      ? { kind } : null;
  }
  const delay = level.structures.inletGate?.delayS ?? level.structures.drain?.delayS ?? 0;
  const horizon = delay + level.teaching.bankLeadS;
  const toBank = (level.limit - reading.height) / estimate.slope;
  return toBank <= horizon ? { kind } : null;
}

export function playStrategy(level, strategy, seed = 126321) {
  const simulation = makeValley(level);
  const kind = tool(level);
  const planned = strategy === "caso" ? randomMove(level, generator(seed)) : null;
  if (strategy === "matematica" && kind === "field") simulation.action("stakes", level.structures.fields.at);
  let frame = simulation.view(), moved = false, intervention = null;
  while (!frame.result) {
    let move;
    if (!moved && strategy === "subito") move = { kind, value: kind === "log"
      ? { x: 2, y: 1, angle: 0, length: .78, width: .12 } : 0 };
    if (!moved && planned && frame.reading.time >= planned.at) move = planned;
    if (!moved && strategy === "vista") {
      if (kind === "log" && frame.reading.time >= level.duration / 2) {
        move = { kind, value: { x: level.structures.mill.at[0], y: level.structures.mill.at[1],
          angle: Math.PI / 2, length: .78, width: .12 } };
      } else if (level.limit && frame.reading.height >= .85 * level.limit) move = { kind };
    }
    if (!moved && strategy === "matematica") move = mathematical(level, frame);
    if (move) {
      simulation.action(move.kind, move.value);
      intervention = frame.reading.time;
      moved = true;
    }
    frame = simulation.step();
  }
  return { won: frame.result.won, at: intervention, height: frame.reading.height, water: Math.max(...frame.reading.water) };
}

export function scorecard(level, trials = 24) {
  const names = ["nulla", "subito", "vista", "matematica"];
  const outcomes = Object.fromEntries(names.map((name) => [name, playStrategy(level, name)]));
  let randomWins = 0;
  for (let i = 0; i < trials; i += 1) {
    if (playStrategy(level, "caso", ((i + 1) * 2654435761) >>> 0).won) randomWins += 1;
  }
  return { ...outcomes, randomWins, trials };
}
