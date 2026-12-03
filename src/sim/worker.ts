/// <reference lib="webworker" />
import { valley } from "../content/valley.mjs";
import { interval, makeValley } from "../game/valley.mjs";
import { presentationField } from "../core/presentation-field.mjs";
import { SimulationClock } from "./clock.js";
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
let activeId = 0;
function sendSteps(count: number) {
  if (!session) return false;
  try {
    let view;
    const start = performance.now();
    let advanced = 0;
    for (; advanced < count; advanced++) {
      view = session.step();
      if (view.result) {
        advanced += 1;
        break;
      }
    }
    if (!view) return false;
    post({
      id: activeId,
      kind: "tick",
      result: {
        ...view,
        field: formatField(view.field),
        stepMs: (performance.now() - start) / advanced,
      },
    });
    return !view.result;
  } catch (error) {
    post({
      id: activeId,
      kind: "tick",
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}
const clock = new SimulationClock(interval, sendSteps);

scope.addEventListener("message", ({ data }: MessageEvent<Request>) => {
  const { kind, id } = data;
  try {
    if (kind === "hero") {
      post({ id, kind, result: formatField(presentationField()) });
      return;
    }
    if (kind === "start") {
      clock.reset();
      activeId = id;
      const level = valley.find((card) => card.id === data.value);
      if (!level) throw new RangeError("Luogo sconosciuto.");
      session = makeValley(level, { borrowed: true });
    }
    if (!session)
      throw new Error("Avvia un luogo prima di far avanzare il tempo.");
    if (id !== activeId) return;
    if (kind === "run") {
      if (![1, 2, 4].includes(data.speed))
        throw new RangeError("Velocità non valida.");
      clock.run(data.speed);
      return;
    }
    if (kind === "pause") {
      clock.pause();
      return;
    }
    if (kind === "tick") {
      clock.pause();
      sendSteps(1);
      return;
    }
    if (kind === "action") {
      if (data.action === "log" && !validWall(data.value))
        throw new RangeError("Tronco non valido.");
      session.action(data.action, data.value);
    }
    const view = session.view();
    const frame: Frame = { ...view, field: formatField(view.field) };
    post({ id, kind, result: frame });
  } catch (error) {
    clock.pause();
    post({
      id,
      kind,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
