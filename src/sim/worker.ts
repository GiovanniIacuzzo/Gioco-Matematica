/// <reference lib="webworker" />
import { valley } from "../content/valley.mjs";
import { makeValley } from "../game/valley.mjs";
import { presentationField } from "../core/presentation-field.mjs";
import type {
  Frame,
  RenderField,
  Request,
  Response,
  Wall,
} from "./protocol.js";

const scope = self as unknown as DedicatedWorkerGlobalScope;
type NumericalField = Omit<
  RenderField,
  "bed" | "depth" | "momentumX" | "momentumY"
> & {
  bed: ArrayLike<number>;
  depth: ArrayLike<number>;
  momentumX: ArrayLike<number>;
  momentumY: ArrayLike<number>;
};

function formatField(field: NumericalField): RenderField {
  return {
    cols: field.cols,
    rows: field.rows,
    time: field.time,
    obstacle: field.obstacle,
    bed: Float32Array.from(field.bed),
    depth: Float32Array.from(field.depth),
    momentumX: Float32Array.from(field.momentumX),
    momentumY: Float32Array.from(field.momentumY),
  };
}

function post(response: Response) {
  const transfers: ArrayBuffer[] = [];
  if ("result" in response) {
    const field =
      "field" in response.result ? response.result.field : response.result;
    transfers.push(
      field.bed.buffer,
      field.depth.buffer,
      field.momentumX.buffer,
      field.momentumY.buffer,
    );
  }
  scope.postMessage(response, transfers);
}

function validWall(wall: Wall) {
  return (
    [wall.x, wall.y, wall.length, wall.width, wall.angle].every(
      Number.isFinite,
    ) &&
    wall.length > 0 &&
    wall.width > 0 &&
    wall.x >= 0 &&
    wall.x <= 4 &&
    wall.y >= 0 &&
    wall.y <= 2
  );
}

let session: ReturnType<typeof makeValley> | undefined;
scope.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  const { kind, id } = data;
  try {
    if (kind === "hero") {
      post({ id, kind, result: formatField(presentationField()) });
      return;
    }
    if (kind === "start") {
      const level = valley.find((card) => card.id === data.value);
      if (!level) throw new RangeError("Luogo sconosciuto.");
      session = makeValley(level);
    }
    if (!session)
      throw new Error("Avvia un luogo prima di far avanzare il tempo.");
    if (kind === "action") {
      if (data.action === "log" && !validWall(data.value))
        throw new RangeError("Tronco non valido.");
      session.action(data.action, data.value);
    }
    const view = kind === "tick" ? session.step() : session.view();
    const frame: Frame = { ...view, field: formatField(view.field) };
    post({ id, kind, result: frame });
  } catch (error) {
    post({
      id,
      kind,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
