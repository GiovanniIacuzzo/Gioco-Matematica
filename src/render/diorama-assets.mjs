import * as T from "../ui/vendor/three.module.min.js";

export const stretch = 1.18;
export const liquid = {
  vertex: `
    attribute float waterDepth;
    attribute float flowAmount;
    varying vec3 worldPoint;
    varying float h;
    varying float flow;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.);
      worldPoint = world.xyz;
      h = waterDepth;
      flow = flowAmount;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragment: `
    uniform float time;
    uniform float lens;
    uniform float ghost;
    varying vec3 worldPoint;
    varying float h;
    varying float flow;
    void main() {
      if (h < 0.001) discard;
      vec2 uv = worldPoint.xz;
      float r1 = sin(uv.x*27. + uv.y*16. - time*2.7);
      float r2 = sin(uv.y*34. - uv.x*13. + time*2.1);
      vec3 normal = normalize(vec3(0.055*r1, 1., 0.055*r2));
      vec3 view = normalize(cameraPosition-worldPoint);
      float fresnel = pow(1.-clamp(dot(view,normal),0.,1.),3.);
      float spark = pow(max(dot(reflect(-normalize(vec3(-.2,.9,.42)),normal),view),0.),25.);
      float caustic = pow(0.5 + 0.5*sin(uv.x*24.+r2*1.6)*sin(uv.y*31.+r1*1.7), 5.);
      vec3 teal = mix(vec3(.09,.56,.52),vec3(.014,.19,.39),clamp(h*1.8,0.,1.));
      vec3 color = teal + vec3(.11,.29,.26)*caustic + vec3(.41,.70,.79)*fresnel + vec3(.68,.76,.62)*spark;
      color += vec3(.49,.55,.49)*smoothstep(.10,.24,flow)*smoothstep(.48,.98,r1*r2);
      color = mix(color,mix(vec3(.06,.32,.49),vec3(.95,.49,.19),clamp(h*1.5,0.,1.)),lens);
      color = mix(color, vec3(.34,.66,.95) + vec3(.28,.29,.12)*caustic, ghost);
      gl_FragColor = vec4(color, mix(mix(.62,.95,clamp(h*2.5,0.,1.)),.49,ghost));
      #include <colorspace_fragment>
    }
  `
};

const soil = new T.MeshStandardMaterial({ color: 0x9b7461, roughness: 0.89 });
export const cream = new T.MeshStandardMaterial({ color: 0xf3dbba, roughness: 0.84 });
const roof = new T.MeshStandardMaterial({ color: 0xca7364, roughness: 0.78 });
export const timber = new T.MeshStandardMaterial({ color: 0x864939, roughness: 0.93 });
export const warmWood = new T.MeshStandardMaterial({ color: 0xe9a56d, roughness: 0.83 });

export function box(parent, dimensions, material, x, y, z) {
  const mesh = new T.Mesh(new T.BoxGeometry(...dimensions), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function house(parent, x, z, size, base) {
  const group = new T.Group();
  group.position.set(x, base, z);
  group.scale.setScalar(size);
  box(group, [.33, .24, .26], cream, 0, .12, 0);
  const a = box(group, [.225, .036, .33], roof, -.09, .269, 0);
  a.rotation.z = Math.PI / 6;
  const b = box(group, [.225, .036, .33], roof, .09, .269, 0);
  b.rotation.z = -Math.PI / 6;
  box(group, [.075, .12, .012], timber, 0, .066, .137);
  box(group, [.044, .049, .014], warmWood, -.105, .159, .139);
  box(group, [.044, .049, .014], warmWood, .105, .159, .139);
  box(group, [.055, .14, .06], soil, .077, .313, -.04);
  parent.add(group);
}

const leaves = [0x508781, 0x83a371].map((color) => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true }));
const rockMaterial = [0xadc2ae, 0x829b91].map((color) => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));

function tree(parent, x, y, z, scale, young) {
  const bough = leaves[Number(young)];
  const group = new T.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);
  const log = new T.Mesh(new T.CylinderGeometry(.026, .035, .22, 6), timber);
  log.position.y = .1;
  group.add(log);
  for (const [radius, elevation] of [[.13,.205],[.102,.288],[.072,.365]]) {
    const branch = new T.Mesh(new T.ConeGeometry(radius, .22, 6), bough);
    branch.rotation.y = Math.PI / 6;
    branch.position.y = elevation;
    group.add(branch);
  }
  parent.add(group);
}

export function addDecoration(world, banked) {
  box(world, [4.25,.2,2.24], soil, 0, -.16, 0);
  box(world, [4.38,.05,2.37], cream, 0, -.285, 0);
  const garden = new T.MeshStandardMaterial({ color: 0x6a937d, roughness: 0.95 });
  box(world, [4.18,.08,.23], garden, 0, .01, -1.02);
  box(world, [4.18,.08,.22], garden, 0, .01, 1.026);
  const parcel = box(world, [1.32,.075,.68], garden, 1.43, .092, .62);
  parcel.rotation.y = -.08;
  const houses = banked ? .32 : .10;
  house(world, 1.15, .55, 1.04, houses);
  house(world, 1.65, .71, .87, houses);
  house(world, 1.57, .33, .75, houses);
  const timberline = banked ? .31 : .065;
  for (const [i, x] of [-1.98,-1.62,-1.24,-.81,-.44,.22,.69,1.26,1.86].entries()) {
    tree(world, x, timberline, -1.015 + .04 * Math.sin(i), .75 + (i % 3) * .16, i % 2 === 0);
  }
  for (const [i, x] of [-1.84,-1.4,-.92,-.55,.13,.68,1.93].entries()) {
    tree(world, x, timberline, 1.045, .72 + (i % 3) * .12, i % 2 !== 0);
  }
  for (let i = 0; i < 13; i += 1) {
    const stone = new T.Mesh(new T.DodecahedronGeometry(.075 + .03 * (i % 3)),
      rockMaterial[i % 2]);
    stone.position.set(-2.01 + (i % 3) * .079, .13 + (i % 2) * .07, -.76 + .115 * i);
    stone.rotation.set(.27 * i, .55 * i, .22);
    world.add(stone);
  }
}

export function surfaceGeometry(state, terrain = false) {
  const { cols, rows } = state;
  const vertex = [];
  const depth = [];
  const flow = [];
  const colors = [];
  const indices = [];
  const low = new T.Color(0x688f7b), high = new T.Color(0xa6ae82);
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const index = j * cols + i;
      const z = state.bed[index];
      const h = state.depth[index];
      const x = (i / (cols - 1) - .5) * 4;
      const y = (j / (rows - 1) - .5) * 2;
      vertex.push(x, (z + (terrain ? 0 : h)) * stretch + (terrain ? 0 : .001), y);
      depth.push(h);
      flow.push(Math.hypot(state.momentumX?.[index] ?? 0, state.momentumY?.[index] ?? 0));
      if (terrain) {
        const color = low.clone().lerp(high, Math.max(0, Math.min(1, z * 5)));
        colors.push(color.r, color.g, color.b);
      }
      if (i + 1 < cols && j + 1 < rows) {
        indices.push(index, index + cols, index + 1, index + 1, index + cols, index + cols + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertex, 3));
  geo.setAttribute("waterDepth", new T.Float32BufferAttribute(depth, 1));
  geo.setAttribute("flowAmount", new T.Float32BufferAttribute(flow, 1));
  if (terrain) geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  if (terrain) geo.computeVertexNormals();
  return geo;
}

export function addWaypoints(world, waypoints) {
  return waypoints.map(({ x, y, state }, i) => {
    const label = document.createElement("canvas");
    label.width = label.height = 96;
    const context = label.getContext("2d");
    context.beginPath();
    context.arc(48, 48, 37, 0, Math.PI * 2);
    context.fillStyle = state === "current" ? "#ffdfb6" : state === "won" ? "#a4dbbc" : "#254452";
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = "#f4ead8";
    context.stroke();
    context.fillStyle = state === "locked" ? "#f4ead8" : "#17343e";
    context.font = "700 43px system-ui";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(i + 1), 48, 48);
    const texture = new T.CanvasTexture(label);
    texture.colorSpace = T.SRGBColorSpace;
    const marker = new T.Sprite(new T.SpriteMaterial({ map: texture, depthTest: false }));
    marker.position.set(x, .48, y);
    marker.scale.set(.32, .32, 1);
    marker.renderOrder = 8;
    marker.userData.waypoint = i;
    world.add(marker);
    return texture;
  });
}
