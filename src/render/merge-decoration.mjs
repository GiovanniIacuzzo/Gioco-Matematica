import * as T from "../ui/vendor/three.module.min.js";

export function installDecoration(world, source) {
  source.updateMatrixWorld(true);
  const groups = new Map();
  source.traverse((part) => {
    if (!part.isMesh) return;
    if (!groups.has(part.material)) groups.set(part.material, []);
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(part.matrixWorld);
    groups.get(part.material).push(geometry);
    part.geometry.dispose();
  });
  for (const [material, pieces] of groups) {
    const length = pieces.reduce((count, piece) => count + piece.attributes.position.array.length, 0);
    const positions = new Float32Array(length), normals = new Float32Array(length);
    let offset = 0;
    for (const piece of pieces) {
      positions.set(piece.attributes.position.array, offset);
      normals.set(piece.attributes.normal.array, offset);
      offset += piece.attributes.position.array.length;
      piece.dispose();
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new T.BufferAttribute(normals, 3));
    world.add(new T.Mesh(geometry, material));
  }
}
