export const solutions = {
  mill: { at: 0, kind: "log", value: { x: 2.55, y: .88, length: .78, width: .12, angle: Math.PI / 2 } },
  fields: { at: 0, kind: "field", value: 0 },
  flood: { at: 2.75, kind: "drain" },
  slope: { at: 2.5, kind: "gate" },
  window: { at: 3, kind: "gate" },
  curve: { at: 3.25, kind: "gate" },
  peak: { at: 4.375, kind: "drain" }
};

export function traverse(create, level, witness) {
  const match = create(level);
  let frame = match.view();
  let placed = false;
  while (!frame.result) {
    if (witness && !placed && frame.reading.time >= witness.at) {
      match.action(witness.kind, witness.value);
      placed = true;
    }
    frame = match.step();
  }
  return frame;
}
