export function projectReading(history, window, horizon, key = "height") {
  const last = history.at(-1);
  const first = history[Math.max(0, history.length - 1 - window)];
  if (last.time === first.time) return null;
  const slope = (last[key] - first[key]) / (last.time - first.time);
  return { from: first.time, time: last.time, start: last[key], until: last.time + horizon,
    slope, target: last[key] + horizon * slope };
}

export function forecastAt(projection, time) {
  return projection.start + projection.slope * (time - projection.time);
}
