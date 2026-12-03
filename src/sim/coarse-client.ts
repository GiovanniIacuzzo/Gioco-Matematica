import type { Frame, RenderField } from "./protocol.js";

type Result =
  | { id: number; field: RenderField; etaM: number }
  | { id: number; error: string };

export class CoarseClient {
  private worker: Worker | null = null;
  private sequence = 0;

  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.sequence += 1;
  }

  run(
    levelId: string,
    frame: Frame,
    horizonS: number,
    onResult: (result: Result) => void,
  ) {
    this.stop();
    const id = this.sequence;
    const worker = new Worker(new URL("./coarse-worker.ts", import.meta.url), {
      type: "module",
    });
    this.worker = worker;
    const receive = (result: Result) => {
      if (result.id !== this.sequence) return;
      this.stop();
      onResult(result);
    };
    worker.addEventListener(
      "message",
      ({ data }: MessageEvent<Result>) => receive(data),
      { once: true },
    );
    worker.addEventListener(
      "error",
      () => receive({ id, error: "Il modello spaziale non risponde." }),
      { once: true },
    );
    worker.postMessage({
      id,
      levelId,
      field: frame.field,
      horizonS,
      controls: {
        gate: false,
        release: frame.release,
        irrigation: frame.irrigation,
        log: frame.log,
      },
    });
  }
}
