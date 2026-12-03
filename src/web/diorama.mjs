import * as T from "./vendor/three.module.min.js";

const stretch = 1.18;
const liquid = {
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
      gl_FragColor = vec4(color, mix(.62,.95,clamp(h*2.5,0.,1.)));
      #include <colorspace_fragment>
    }
  `
};

const soil = new T.MeshStandardMaterial({ color: 0x9b7461, roughness: 0.89 });
const cream = new T.MeshStandardMaterial({ color: 0xf3dbba, roughness: 0.84 });
const roof = new T.MeshStandardMaterial({ color: 0xca7364, roughness: 0.78 });
const timber = new T.MeshStandardMaterial({ color: 0x864939, roughness: 0.93 });
const warmWood = new T.MeshStandardMaterial({ color: 0xe9a56d, roughness: 0.83 });

function box(parent, dimensions, material, x, y, z) {
  const mesh = new T.Mesh(new T.BoxGeometry(...dimensions), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function house(parent, x, z, size, base) {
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

function tree(parent, x, y, z, scale, young) {
  const bough = new T.MeshStandardMaterial({ color: young ? 0x83a371 : 0x508781, roughness: .92, flatShading: true });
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

function addDecoration(world, banked) {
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
      new T.MeshStandardMaterial({ color: i % 2 ? 0x829b91 : 0xadc2ae, roughness: 1, flatShading: true }));
    stone.position.set(-2.01 + (i % 3) * .079, .13 + (i % 2) * .07, -.76 + .115 * i);
    stone.rotation.set(.27 * i, .55 * i, .22);
    world.add(stone);
  }
}

function surfaceGeometry(state, terrain = false) {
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
  geo.computeVertexNormals();
  return geo;
}

function addWaypoints(world, waypoints) {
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
    world.add(marker);
    return texture;
  });
}

export function createDiorama(canvas, { compact = false, waypoints = [] } = {}) {
  let renderer;
  try {
    if (!canvas.getContext("webgl2", { alpha: true, antialias: true })) return null;
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(compact ? 35 : 31, 1, .1, 35);
  const world = new T.Group();
  scene.add(world);
  scene.add(new T.HemisphereLight(0xddedff, 0x9b7761, 2.45));
  const key = new T.DirectionalLight(0xffe6c6, 3.2);
  key.position.set(-3, 5, 3);
  scene.add(key);
  addDecoration(world, !compact);
  const waypointTextures = addWaypoints(world, waypoints);

  const land = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({
    roughness: 1, vertexColors: true, side: T.DoubleSide
  }));
  const water = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({
    vertexShader: liquid.vertex, fragmentShader: liquid.fragment,
    transparent: true, depthWrite: true, side: T.DoubleSide,
    uniforms: { time: { value: 0 }, lens: { value: 0 } }
  }));
  const grid = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({
    color: 0xf7df9d, opacity: .46, transparent: true, depthTest: false
  }));
  grid.visible = false;
  grid.renderOrder = 5;
  const arrows = new T.Group();
  arrows.visible = false;
  arrows.renderOrder = 6;
  const obstacle = new T.Group();
  const trunk = new T.Mesh(new T.CylinderGeometry(.086, .086, 1.87, 12, 1),
    [timber, warmWood, warmWood]);
  trunk.rotation.x = Math.PI / 2;
  obstacle.add(trunk);
  obstacle.visible = false;
  world.add(land, water, grid, arrows, obstacle);

  let heading = -.52, tilt = .72, pointer, request, ready = false, disposed = false;
  let changed = true, field, placing = false;
  const ray = new T.Raycaster();
  const listeners = new AbortController();
  const opts = { signal: listeners.signal };
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const resize = new ResizeObserver(() => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || disposed) return;
    renderer.setSize(width, height, false);
    changed = true;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });
  resize.observe(canvas);

  function render(now) {
    if (disposed) return;
    request = requestAnimationFrame(render);
    if (!ready || !canvas.clientWidth || media.matches && !changed) return;
    changed = false;
    const orbit = compact ? 6.05 : 7.6;
    camera.position.set(Math.sin(heading) * orbit * Math.cos(tilt), orbit * Math.sin(tilt),
      Math.cos(heading) * orbit * Math.cos(tilt));
    camera.lookAt(0, .07, 0);
    water.material.uniforms.time.value = media.matches ? 0 : now * .001;
    renderer.render(scene, camera);
  }

  canvas.addEventListener("pointerdown", (event) => {
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: 0 };
    canvas.setPointerCapture(event.pointerId);
  }, opts);
  canvas.addEventListener("pointermove", (event) => {
    if (pointer?.id !== event.pointerId) return;
    pointer.dragged += Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (placing && !grid.visible) return;
    changed = true;
    heading += (pointer.x - event.clientX) * .008;
    tilt = Math.max(.30, Math.min(1.38, tilt + (event.clientY - pointer.y) * .006));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, opts);
  function cell(x, y) {
    if (!field || !grid.visible) return;
    const i = Math.max(0, Math.min(field.cols - 1, Math.round(x / 4 * (field.cols - 1))));
    const j = Math.max(0, Math.min(field.rows - 1, Math.round(y / 2 * (field.rows - 1))));
    const k = j * field.cols + i;
    const h = field.depth[k];
    canvas.dispatchEvent(new CustomEvent("model-sample", { detail: {
      i, j, h, eta: field.bed[k] + h, u: h > 1e-8 ? (field.momentumX?.[k] ?? 0) / h : 0,
      v: h > 1e-8 ? (field.momentumY?.[k] ?? 0) / h : 0
    } }));
  }

  canvas.addEventListener("pointerup", (event) => {
    if (pointer?.id !== event.pointerId || !ready || !grid.visible && !placing) return;
    if (grid.visible && pointer.dragged >= 5) return;
    const bounds = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2), camera);
    const hit = ray.intersectObjects([water, land])[0];
    if (!hit) return;
    const x = hit.point.x + 2, y = hit.point.z + 1;
    if (grid.visible) cell(x, y);
    else canvas.dispatchEvent(new CustomEvent("model-place", { detail: { x, y } }));
  }, opts);
  for (const kind of ["pointercancel", "lostpointercapture", "pointerup"]) {
    canvas.addEventListener(kind, () => { pointer = null; }, opts);
  }
  canvas.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && grid.visible) {
      event.preventDefault();
      cell(2, 1);
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    changed = true;
    event.preventDefault();
    if (event.key === "ArrowLeft") heading -= .13;
    if (event.key === "ArrowRight") heading += .13;
    if (event.key === "ArrowUp") tilt = Math.min(1.38, tilt + .10);
    if (event.key === "ArrowDown") tilt = Math.max(.30, tilt - .10);
  }, opts);
  request = requestAnimationFrame(render);

  function replace(mesh, geometry) {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }

  function clearArrows() {
    for (const object of [...arrows.children]) {
      arrows.remove(object);
      object.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
    }
  }

  return {
    use(state, log = state.obstacle) {
      if (disposed) return;
      changed = true;
      field = state;
      replace(land, surfaceGeometry(state, true));
      replace(water, surfaceGeometry(state));
      const samples = [];
      for (let j = 0; j < state.rows; j += 4) {
        for (let i = 0; i < state.cols; i += 4) {
          const nx = Math.min(i + 4, state.cols - 1);
          const ny = Math.min(j + 4, state.rows - 1);
          const point = (cx, cy) => [(cx / (state.cols - 1) - .5) * 4,
            stretch * (state.bed[cy * state.cols + cx] + state.depth[cy * state.cols + cx]) + .008,
            (cy / (state.rows - 1) - .5) * 2];
          if (nx > i) samples.push(...point(i, j), ...point(nx, j));
          if (ny > j) samples.push(...point(i, j), ...point(i, ny));
        }
      }
      const lines = new T.BufferGeometry();
      lines.setAttribute("position", new T.Float32BufferAttribute(samples, 3));
      replace(grid, lines);
      clearArrows();
      for (let j = 2; j < state.rows; j += 6) {
        for (let i = 2; i < state.cols; i += 6) {
          const index = j * state.cols + i;
          const mx = state.momentumX?.[index] ?? 0, my = state.momentumY?.[index] ?? 0;
          const rate = Math.hypot(mx, my);
          if (rate < 0.015) continue;
          const start = new T.Vector3((i / (state.cols - 1) - .5) * 4,
            stretch * (state.bed[index] + state.depth[index]) + .04, (j / (state.rows - 1) - .5) * 2);
          const direction = new T.Vector3(mx / rate, 0, my / rate);
          arrows.add(new T.ArrowHelper(direction, start, Math.min(.25, .075 + .23 * rate), 0xffe5a5, .038, .026));
        }
      }
      obstacle.visible = Boolean(log);
      if (log) {
        trunk.scale.y = log.length / 1.87;
        trunk.scale.x = trunk.scale.z = log.width / 0.172;
        const i = Math.max(0, Math.min(state.cols - 1, Math.floor(log.x / 4 * state.cols)));
        const j = Math.max(0, Math.min(state.rows - 1, Math.floor(log.y / 2 * state.rows)));
        const index = j * state.cols + i;
        obstacle.position.set(log.x - 2, (state.bed[index] + state.depth[index] * .64) * stretch + .05, log.y - 1);
        obstacle.rotation.y = Math.PI / 2 - log.angle;
      }
      ready = true;
      canvas.dataset.diorama = "ready";
    },
    place(active) {
      placing = active;
      canvas.dataset.placing = String(active);
    },
    lens(active) {
      changed = true;
      water.material.uniforms.lens.value = active ? 1 : 0;
      grid.visible = arrows.visible = active;
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(request);
      resize.disconnect();
      listeners.abort();
      clearArrows();
      scene.traverse((mesh) => {
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((value) => value.dispose());
        else mesh.material?.dispose();
      });
      waypointTextures.forEach((texture) => texture.dispose());
      renderer.dispose();

    }
  };
}
