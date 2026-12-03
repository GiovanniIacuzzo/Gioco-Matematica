/// <reference lib="webworker" />
import { formatField } from "./transport.js";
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
    const projected = formatField(field);
    scope.postMessage({ id: data.id, field: projected, etaM }, [
      projected.bed.buffer,
      projected.depth.buffer,
      projected.momentumX.buffer,
      projected.momentumY.buffer,
    ]);
  } catch (error) {
    scope.postMessage({
      id: data.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
