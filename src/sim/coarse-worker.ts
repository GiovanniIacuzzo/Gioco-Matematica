/// <reference lib="webworker" />
import { valley } from "../content/valley.mjs";
import { spatialPreview } from "./coarse.mjs";
import type { RenderField, Wall } from "./protocol.js";

type Hypothesis = {
  gate: boolean;
  release: boolean;
  irrigation: number;
  log: Wall | null;
};
type Request = {
  id: number;
  levelId: string;
  field: RenderField;
  controls: Hypothesis;
  horizonS: number;
};

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  try {
    const level = valley.find((card) => card.id === data.levelId);
    if (!level) throw new Error("Luogo sconosciuto.");
    const { field, etaM } = spatialPreview(
      data.field,
      level,
      data.controls,
      data.horizonS,
    );
    const { time, cols, rows, bed, depth, momentumX, momentumY } = field;
    const projected = { time, cols, rows, bed, depth, momentumX, momentumY };
    scope.postMessage({ id: data.id, field: projected, etaM }, [
      bed.buffer,
      depth.buffer,
      momentumX.buffer,
      momentumY.buffer,
    ]);
  } catch (error) {
    scope.postMessage({
      id: data.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
