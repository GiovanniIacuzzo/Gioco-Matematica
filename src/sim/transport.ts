import type { RenderField } from "./protocol.js";

type NumericalField = Omit<
  RenderField,
  "bed" | "depth" | "momentumX" | "momentumY"
> & {
  bed: ArrayLike<number>;
  depth: ArrayLike<number>;
  momentumX: ArrayLike<number>;
  momentumY: ArrayLike<number>;
};

export function formatField(field: NumericalField): RenderField {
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
