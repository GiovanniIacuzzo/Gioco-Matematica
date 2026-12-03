import * as T from "../ui/vendor/three.module.min.js";
import { stretch } from "./diorama-assets.mjs";

export function createForecastPlane(world) {
  const shape = new T.PlaneGeometry(1.05, .58);
  shape.rotateX(-Math.PI / 2);
  const surface = new T.Mesh(shape, new T.MeshBasicMaterial({
    color: 0x9de8fc, side: T.DoubleSide, transparent: true, opacity: .43, depthWrite: false
  }));
  const outline = new T.LineSegments(new T.EdgesGeometry(shape), new T.LineBasicMaterial({
    color: 0xd7f6ff, transparent: true, opacity: .9, depthTest: false, depthWrite: false
  }));
  const group = new T.Group();
  group.add(surface, outline);
  surface.renderOrder = 7;
  outline.renderOrder = 8;
  group.visible = false;
  world.add(group);
  return (heightM, point) => {
    group.visible = Number.isFinite(heightM);
    if (group.visible) group.position.set(point[0] - 2, heightM * stretch, point[1] - 1);
  };
}
