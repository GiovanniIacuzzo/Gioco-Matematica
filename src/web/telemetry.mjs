export function telemetry(state) {
  const [near, far] = state.mills;
  return { time: state.time, near: near.volume, far: far.volume, nearRate: near.rate, farRate: far.rate };
}
