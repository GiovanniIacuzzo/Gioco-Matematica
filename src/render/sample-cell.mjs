export function sampleCell(field, xM, yM) {
  const i = Math.max(0, Math.min(field.cols - 1, Math.round(xM / 4 * (field.cols - 1))));
  const j = Math.max(0, Math.min(field.rows - 1, Math.round(yM / 2 * (field.rows - 1))));
  const index = j * field.cols + i;
  const h = field.depth[index];
  return { i, j, h, eta: field.bed[index] + h,
    u: h > 1e-8 ? (field.momentumX?.[index] ?? 0) / h : 0,
    v: h > 1e-8 ? (field.momentumY?.[index] ?? 0) / h : 0 };
}
