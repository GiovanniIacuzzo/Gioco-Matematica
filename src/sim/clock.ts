import type { PlaybackSpeed } from "./protocol.js";

const wakeEveryMs = 8;
const maxElapsedS = 0.25;

export class SimulationClock {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private since = 0;
  private creditS = 0;
  private speed: PlaybackSpeed = 1;

  constructor(
    private readonly tickS: number,
    private readonly consume: (steps: number) => boolean,
  ) {}

  run(speed: PlaybackSpeed) {
    if (this.timer !== undefined) {
      this.accumulate(performance.now());
      this.speed = speed;
      return;
    }
    this.speed = speed;
    this.since = performance.now();
    this.timer = setTimeout(() => this.wake(), wakeEveryMs);
  }

  pause() {
    if (this.timer === undefined) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.creditS %= this.tickS;
  }

  reset() {
    this.pause();
    this.creditS = 0;
  }

  private accumulate(now: number) {
    this.creditS +=
      Math.min(maxElapsedS, (now - this.since) * 0.001) * this.speed;
    this.since = now;
  }

  private wake() {
    this.accumulate(performance.now());
    const steps = Math.floor(this.creditS / this.tickS);
    this.creditS -= steps * this.tickS;
    if (steps > 0 && !this.consume(steps)) {
      this.reset();
      return;
    }
    this.timer = setTimeout(() => this.wake(), wakeEveryMs);
  }
}
