import * as T from "../ui/vendor/three.module.min.js";
import { stretch } from "./diorama-assets.mjs";

export function createFlowArrows() {
  const shape = new T.Shape();
  shape.moveTo(0, -.024); shape.lineTo(.62, -.024); shape.lineTo(.62, -.12);
  shape.lineTo(1, 0); shape.lineTo(.62, .12); shape.lineTo(.62, .024);
  shape.lineTo(0, .024); shape.closePath();
  const geometry = new T.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const arrows = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({
    color: 0xffe5a5, side: T.DoubleSide, depthTest: false
  }), 512);
  arrows.frustumCulled = false;
  arrows.count = 0;
  arrows.visible = false;
  arrows.renderOrder = 6;
  arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const transform = new T.Object3D();

  function update(field) {
    let count = 0;
    for (let j = 2; j < field.rows; j += 6) {
      for (let i = 2; i < field.cols; i += 6) {
        const index = j * field.cols + i;
        const mx = field.momentumX?.[index] ?? 0, my = field.momentumY?.[index] ?? 0;
        const rate = Math.hypot(mx, my);
        if (rate < .015 || count >= 512) continue;
        transform.position.set((i / (field.cols - 1) - .5) * 4,
          stretch * (field.bed[index] + field.depth[index]) + .04, (j / (field.rows - 1) - .5) * 2);
        transform.rotation.y = -Math.atan2(my, mx);
        transform.scale.setScalar(Math.min(.25, .075 + .23 * rate));
        transform.updateMatrix();
        arrows.setMatrixAt(count, transform.matrix);
        count += 1;
      }
    }
    arrows.count = count;
    arrows.instanceMatrix.needsUpdate = true;
  }
  return { arrows, update };
}
