import { afterEach, expect, test, vi } from "vitest";
import { SimulationClock } from "../src/sim/clock.js";

afterEach(() => vi.useRealTimers());

test("L’accumulatore avanza a ×1, ×2 e ×4 e si ferma in pausa", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  let steps = 0;
  const clock = new SimulationClock(.125, (elapsed) => {
    steps += elapsed;
    return true;
  });
  for (const [speed, expected] of [[1, 8], [2, 16], [4, 32]] as const) {
    const initial = steps;
    clock.run(speed);
    vi.advanceTimersByTime(1000);
    clock.pause();
    expect(steps - initial).toBe(expected);
    vi.advanceTimersByTime(2000);
    expect(steps - initial).toBe(expected);
  }
  clock.reset();
});
