import * as T from "../ui/vendor/three.module.min.js";
import { box, cream, house, timber, warmWood } from "./diorama-assets.mjs";

export function createFixtures(world, { wheelAt, fieldPads, sluice }) {
  const wheel = new T.Group();
  if (wheelAt) {
    house(world, wheelAt[0] - 2, wheelAt[1] - .83, 1, .14);
    wheel.position.set(wheelAt[0] - 2.19, .32, wheelAt[1] - .83);
    wheel.scale.setScalar(1.25);
    const rim = new T.Mesh(new T.TorusGeometry(.145, .025, 6, 18), timber);
    wheel.add(rim);
    for (let i = 0; i < 10; i += 1) {
      const arm = new T.Group();
      arm.rotation.z = i * Math.PI / 5;
      box(arm, [.025,.15,.035], warmWood, 0,.076,0);
      box(arm, [.07,.026,.13], timber, 0,.146,0);
      wheel.add(arm);
    }
    world.add(wheel);
  }
  const crop = new T.MeshStandardMaterial({ color: 0xc6ab64, roughness: 1 });
  for (const [x, y] of fieldPads) {
    for (let row = 0; row < 4; row += 1) box(world, [.50,.03,.044], crop, x - 2.0,.22,y - 1.27 + .085 * row);
  }
  const lock = new T.Group();
  const focus = new T.Mesh(new T.RingGeometry(.20, .216, 32),
    new T.MeshBasicMaterial({ color: 0xffca84, transparent: true, opacity: .8, side: T.DoubleSide }));
  if (sluice) {
    const [x,z] = sluice;
    for (const side of [-.22,.22]) box(world, [.065,.38,.07], timber, x - 2,.22,z - 1 + side);
    lock.position.set(x - 2,.22,z - 1);
    const blade = box(lock, [.05,.2,.4], warmWood,0,0,0);
    blade.userData.actuator = true;
    focus.rotation.x = -Math.PI / 2;
    focus.position.set(x - 2,.055,z - 1);
  }
  focus.visible = Boolean(sluice);
  world.add(lock, focus);
  const bankMark = box(world, [.78,.010,.025], new T.MeshBasicMaterial({ color: 0xff594f, depthTest: false }), 1.48,0,.89);
  bankMark.visible = false;
  bankMark.renderOrder = 8;
  const varnish = [new T.MeshStandardMaterial({ color: 0x7fe3c7 }), warmWood];
  const alarm = new T.MeshStandardMaterial({ color: 0xff8071, emissive: 0x9a3e34 });
  const staffs = Array.from({ length: 2 }, (_, index) => {
    const group = new T.Group();
    box(group, [.04,.38,.04], cream, 0,.19,0);
    for (let i = 0; i < 5; i += 1) box(group, [.044,.025,.044], timber, 0,.07 + i * .06,0);
    box(group, [.09,.045,.04], varnish[index],.025,.365,0);
    group.userData.alarm = box(group, [.062,.026,.067], alarm,0,0,0);
    group.userData.alarm.visible = false;
    group.visible = false;
    world.add(group);
    return group;
  });

  return { wheel, lock, staffs, bankMark, focus };
}
