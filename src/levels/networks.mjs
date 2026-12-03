function midpoint(reach, t) {
  const { from, to } = reach;
  return {
    x: from.x + t * (to.x - from.x),
    y: from.y + t * (to.y - from.y),
    bed: from.bed + t * (to.bed - from.bed)
  };
}

function addPath(terrain, radius, ...points) {
  const extra = points.slice(1).map((to, i) => ({ from: points[i], to, radius }));
  return [...terrain, ...extra];
}

export function networkFor(definition, shape, bend = 0) {
  const [entry, entryEnd, near, nearEnd, , , , , bypass, bypassEnd] = definition.terrain;
  let terrain = definition.terrain;
  const leftBank = definition.source.y < definition.height / 2 ? 1 : -1;
  if (shape === "isola") {
    const start = midpoint(entry, 0.6);
    const end = entryEnd.to;
    const arc = { x: start.x + 52, y: start.y + leftBank * (60 + bend), bed: start.bed - 0.32 };
    terrain = addPath(terrain, 16, start, arc, end);
  } else if (shape === "stagno") {
    const start = midpoint(nearEnd, 0.33);
    const outward = start.y < definition.height / 2 ? -1 : 1;
    const neck = { x: start.x + 14, y: start.y + outward * 37, bed: start.bed + 0.21 };
    const pool = { x: neck.x + 37, y: Math.max(48, Math.min(definition.height - 48, neck.y + outward * 30)),
      bed: start.bed - 0.18 };
    terrain = addPath(terrain, 12, start, neck);
    terrain = addPath(terrain, 28, neck, pool);
  } else if (shape === "affluente") {
    const end = midpoint(near, 0.54);
    const sign = end.y < definition.height / 2 ? -1 : 1;
    const tributary = { x: end.x - 93, y: end.y + sign * (88 + bend), bed: end.bed + 0.9,
      label: "Affluente", rate: 3, radius: 17 };
    const mid = { x: end.x - 29, y: end.y + sign * 47, bed: end.bed + 0.4 };
    terrain = addPath(terrain, 16, tributary, mid, end);
    return { ...definition, terrain, tributaries: [tributary],
      source: { ...definition.source, rate: definition.source.rate - tributary.rate } };
  } else if (shape === "ansa-lunga") {
    const start = midpoint(bypass, 0.41);
    const end = bypassEnd.to;
    const inward = start.y < definition.height / 2 ? 1 : -1;
    const bendPoint = { x: start.x + 55, y: Math.max(18, Math.min(definition.height - 18, start.y - inward * 39)),
      bed: start.bed + 0.22 };
    terrain = addPath(terrain, 12, start, bendPoint, end);
  } else {
    return definition;
  }
  return { ...definition, terrain };
}

export function elbow(definition) {
  const bypass = definition.terrain[4];
  const start = { ...bypass.from };
  const arc = { x: 469, y: 62, bed: start.bed - 0.02 };
  const end = { x: 360, y: 73, bed: start.bed - 0.43 };
  return { ...definition, terrain: addPath(definition.terrain, 14, start, arc, end) };
}

export function district(definition, extended = false) {
  const nearReach = definition.terrain[3];
  const port = midpoint(nearReach, 0.56);
  const sign = port.y < definition.height / 2 ? -1 : 1;
  const mill = { x: port.x + 29, y: Math.max(29, Math.min(definition.height - 29, port.y + sign * 47)),
    bed: port.bed - 0.55, id: "hamlet", label: "Mulino del borgo", kind: "mill", radius: 21, rate: 9, weight: 2 };
  const drain = midpoint(definition.terrain[6], 0.18);
  const culvert = { ...drain, id: "sluice", label: "Scolmatore", kind: "capture", radius: 12, rate: 1.4, weight: 0.5 };
  let terrain = addPath(definition.terrain, 16, port, mill);
  const outlets = [...definition.outlets, mill, culvert];
  if (extended) {
    const ridge = midpoint(definition.terrain[2], 0.80);
    const side = ridge.y < definition.height / 2 ? -1 : 1;
    const annex = { x: ridge.x - 26, y: Math.max(26, Math.min(definition.height - 26, ridge.y + side * 59)),
      bed: ridge.bed - 0.48, id: "farm", label: "Mulino del prato", kind: "mill", radius: 19, rate: 3, weight: 0.8 };
    const pool = midpoint(definition.terrain[3], 0.12);
    const spillway = { ...pool, id: "ditch", label: "Fosso", kind: "capture", radius: 11, rate: 1.5, weight: 0.9 };
    terrain = addPath(terrain, 14, ridge, annex);
    outlets.push(annex, spillway);
  }
  return { ...definition, terrain, outlets };
}
