import { shallowWater } from "./saint-venant.mjs";

export const interval = .125;
export const upper = [2.8, .54], lower = [2.8, 1.46];
export const village = [3.15, 1.26];
export const mill = [2.22, 1.45];
export const peakMill = [1.53, 1.11];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makeValley(level) {
  const cols = 56, rows = 28, dx = 4 / cols;
  const bed = new Float64Array(cols * rows);
  const depth = bed.slice(), inlet = [], outlets = [[], []], drain = [];
  const field = level.id === "fields", wheel = level.id === "mill", peak = level.id === "peak";
  let gate = true, release = false, irrigation = -1, log = null, peakRelease = false;
  let previous = [0, 0], water = [0, 0], flow = 0, result = null, flooded = false;
  const history = [];
  let stakes = [];
  for (let i = 0; i < bed.length; i += 1) {
    const x = (i % cols + .5) * dx, y = (Math.floor(i / cols) + .5) * dx;
    const axis = .90 + .055 * Math.sin(2.1 * x);
    const branch = Math.abs(y - (.56 + .015 * Math.sin(x * 3)));
    const other = Math.abs(y - 1.46);
    const divide = x < 1 ? 0 : clamp((x - 1) * 2, 0, 1);
    const channel = field ? (1 - divide) * Math.abs(y - .85) + divide * Math.min(branch, other + .055)
      : wheel ? Math.min(Math.abs(y - axis), .10 + Math.abs(y - 1.39) + Math.max(0, Math.abs(x - 2.25) - .55) * .8)
      : Math.max(0, Math.abs(y - 1) - .25 * Math.sin(Math.PI * x / 4));
    const bank = clamp((channel - .095) / .32, 0, 1);
    bed[i] = .092 - .017 * x + .27 * bank * bank * (3 - 2 * bank);
    const surface = wheel ? .132 + .036 * Math.exp(-((x - .5) ** 2) / .24)
      : field ? .103 + .14 * Math.exp(-((x - .6) ** 2) / .3)
      : .113 + .028 * Math.exp(-((x - .3) ** 2) / .25);
    depth[i] = Math.max(0, surface - bed[i]);
    if (x < .36 && Math.abs(y - (field ? .85 : wheel ? .91 : 1)) < .16) inlet.push(i);
    const wheelAt = peak ? peakMill : mill;
    if ((wheel || peak) && Math.hypot(x - wheelAt[0], y - wheelAt[1]) < .16) outlets[0].push(i);
    if (field) [upper, lower].forEach(([px,py], j) => { if (Math.hypot(x - px, y - py) < .15) outlets[j].push(i); });
    if (x > 3.5 && Math.abs(y - 1.02) < .33) drain.push(i);
  }
  const sources = new Set(inlet), sinks = outlets.map((items) => new Set(items)), drains = new Set(drain);
  const rate = (t) => {
    if (wheel) return .088;
    if (field) return t < 2.1 ? .17 : .01;
    if (level.id === "flood") return .036 + (t > 1.6 && t < 4.9 ? .27 : 0);
    if (level.id === "peak") return .075 + .35 * Math.exp(-((t - 2.6) ** 2) / 1.15);
    if (level.id === "curve") return .035 + .41 * clamp((t - 1.1) / 3.2, 0, 1) ** 2;
    return .076 + (level.id === "window" && t > 1.7 ? .23 : .12 * clamp(t / 3, 0, 1));
  };
  const model = shallowWater({ cols, rows, dx, bed, depth, trackSources: true, manning: .025,
    source(i, t, h) {
      if (sources.has(i)) return gate ? rate(t) / (inlet.length * dx ** 2) : 0;
      if ((wheel || peak) && sinks[0].has(i)) return -(peak ? .48 : 2.7) * h;
      if (field && irrigation >= 0 && sinks[irrigation].has(i)) return -3.4 * h;
      if (drains.has(i)) return -(release ? 6.1 : wheel || field ? .55 : 0) * h;
      return 0;
    }
  });
  const point = ([x,y]) => clamp(Math.floor(y / dx),0,rows-1) * cols + clamp(Math.floor(x / dx),0,cols-1);
  function measure(state) {
    const surface = (at) => state.depth[point(at)] + bed[point(at)];
    return { time: state.time, height: surface(village),
      stakes: stakes.map((at) => state.depth[point(at)]), water: [...water], flow,
      reserve: inlet.reduce((sum, i) => sum + state.exchanged[i], 0) };
  }
  let state = model.snapshot();
  history.push(measure(state));
  function step() {
    if (result) return view();
    const before = state.time;
    state = model.until(Math.min(level.duration, before + interval));
    water = outlets.map((cells) => cells.reduce((sum, i) => sum - state.exchanged[i], 0));
    flow = (water[0] - previous[0]) / (state.time - before);
    previous = water;
    const reading = measure(state);
    history.push(reading);
    flooded ||= Boolean(level.limit && reading.height > level.limit);
    if (flooded) result = { won: false, reason: "La piena ha superato la riva.", time: state.time };
    else if (state.time >= level.duration) {
      const won = level.target ? Math.max(...water) >= level.target : reading.reserve >= (level.reserve ?? 0) &&
        (level.id !== "peak" || peakRelease && reading.height <= level.finalLimit && water[0] >= level.flour);
      result = { won, time: state.time, reason: won ? "La valle è al sicuro." : level.target
        ? "Non è arrivata abbastanza acqua." : level.id === "peak" ? water[0] < level.flour ? "La ruota ha ricevuto troppo poca acqua." : "Lo scarico non ha seguito il picco."
          : "La paratoia ha lasciato entrare troppo poca acqua." };
    }
    return view();
  }
  function action(kind, value) {
    if (result) return;
    if (kind === "log" && wheel) { log = value; model.setObstacles(log ? [log] : []); }
    if (kind === "stakes") {
      const dropped = value.length > 2;
      stakes = value.slice(-2);
      if (dropped) for (const reading of history) reading.stakes = reading.stakes.slice(1);
    }
    if (kind === "gate" && level.chapter === 2 && level.id !== "peak") gate = !gate;
    if (kind === "drain" && ["flood", "peak"].includes(level.id)) {
      release = !release;
      if (release && level.id === "peak") {
        const rise = projectReading(history, 2, interval);
        peakRelease ||= Boolean(rise && rise.start > .36 && Math.abs(rise.slope) <= .075);
      }
    }
    if (kind === "field" && field) irrigation = irrigation === value ? -1 : value;
  }
  function view() {
    return { field: state, reading: history.at(-1), history: history.slice(), stakes, log, gate, release, irrigation, result };
  }
  return { step, action, view };
}

export function projectReading(history, window, horizon, key = "height") {
  const last = history.at(-1);
  const first = history[Math.max(0, history.length - 1 - window)];
  if (last.time === first.time) return null;
  const slope = (last[key] - first[key]) / (last.time - first.time);
  return { from: first.time, time: last.time, start: last[key], until: last.time + horizon,
    slope, target: last[key] + horizon * slope };
}
