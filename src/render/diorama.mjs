import { createForecastPlane } from "./forecast-plane.mjs";
import { sampleCell } from "./sample-cell.mjs";
import * as T from "../ui/vendor/three.module.min.js";

import { addDecoration, addWaypoints, liquid, stretch, surfaceGeometry, timber, warmWood } from "./diorama-assets.mjs";
import { createFixtures } from "./fixtures.mjs";

export function createDiorama(canvas, { compact = false, waypoints = [], live = false, wheelAt = null, fieldPads = [], sluice = null } = {}) {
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
  const markers = world.children.filter((item) => item.userData.waypoint != null);
  const forecast = live ? createForecastPlane(world) : () => {};
  const { wheel, lock, staffs } = createFixtures(world, { wheelAt, fieldPads, sluice });
  const land = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({
    roughness: 1, vertexColors: true, side: T.DoubleSide
  }));
  const water = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({
    vertexShader: liquid.vertex, fragmentShader: liquid.fragment,
    transparent: true, depthWrite: true, side: T.DoubleSide,
    uniforms: { time: { value: 0 }, lens: { value: 0 }, ghost: { value: 0 } }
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

  let heading = -.52, tilt = live && innerWidth < 650 ? 1.15 : .72, pointer, request, ready = false, disposed = false;
  let blend, previousPositions;
  let changed = true, field, placing = false, turning = false, zoom = 1, wheelSpeed = 0, lastRender = 0;
  const listeners = new AbortController();
  const opts = { signal: listeners.signal };
  let ratio = Math.min(window.devicePixelRatio || 1, 1.65), samplesFPS = 0, slow = 0;
  canvas.addEventListener("wheel", (event) => {
    if (!live || !event.ctrlKey && document.activeElement !== canvas) return;
    event.preventDefault();
    zoom = Math.max(.65, Math.min(1.4, zoom + event.deltaY * .001));
    changed = true;
  }, { ...opts, passive: false });
  const pinch = new Map();
  let spread = 0, touchAngle = 0;
  function trackPinch(event) {
    if (event.pointerType !== "touch") return;
    if (event.type === "pointermove" && !pinch.has(event.pointerId)) return;
    pinch.set(event.pointerId, [event.clientX, event.clientY]);
    if (pinch.size !== 2) return;
    const [a,b] = [...pinch.values()];
    const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (spread > 0 && turning) {
      const delta = Math.atan2(Math.sin(heading - touchAngle), Math.cos(heading - touchAngle));
      canvas.dispatchEvent(new CustomEvent("model-rotate", { detail: delta }));
    } else if (spread > 0) zoom = Math.max(.65, Math.min(1.4, zoom * spread / Math.max(distance, 1)));
    touchAngle = heading;
    spread = distance;
    changed = true;
  }
  const ray = new T.Raycaster();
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
    const elapsed = lastRender ? now - lastRender : 16;
    lastRender = now;
    if (live && !media.matches && elapsed < 400) {
      samplesFPS += 1;
      if (elapsed > 23) slow += 1;
      if (samplesFPS === 90) {
        if (slow > 35 && ratio > .8) {
          ratio = Math.max(.8, ratio * .75);
          renderer.setPixelRatio(ratio);
          renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
        }
        samplesFPS = slow = 0;
      }
    }
    if (!media.matches) wheel.rotation.z -= Math.min(elapsed, 50) * wheelSpeed * .008;
    const orbit = (compact ? 6.05 : 7.6) * zoom;
    camera.position.set(Math.sin(heading) * orbit * Math.cos(tilt), orbit * Math.sin(tilt),
      Math.cos(heading) * orbit * Math.cos(tilt));
    camera.lookAt(0, .07, 0);
    if (blend) {
      const alpha = Math.min(1, (now - blend.start) / 230);
      const positions = water.geometry.attributes.position;
      for (let i = 1; i < positions.array.length; i += 3) {
        positions.array[i] = blend.from[i] + (blend.target[i] - blend.from[i]) * alpha;
      }
      positions.needsUpdate = true;
      if (alpha >= 1) blend = null;
    }
    water.material.uniforms.time.value = media.matches ? 0 : now * .001;
    renderer.render(scene, camera);
  }

  canvas.addEventListener("pointerdown", (event) => {
    trackPinch(event);
    if (pinch.size > 1) { pointer = null; canvas.setPointerCapture(event.pointerId); return; }
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: 0 };
    canvas.setPointerCapture(event.pointerId);
  }, opts);
  canvas.addEventListener("pointermove", (event) => {
    trackPinch(event);
    if (pointer?.id !== event.pointerId || pinch.size > 1) return;
    pointer.dragged += Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (placing && !grid.visible) return;
    changed = true;
    heading += (pointer.x - event.clientX) * .008;
    tilt = Math.max(.30, Math.min(1.38, tilt + (event.clientY - pointer.y) * .006));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, opts);
  const cell = (x, y) => {
    if (field && grid.visible) canvas.dispatchEvent(
      new CustomEvent("model-sample", { detail: sampleCell(field, x, y) })
    );
  };

  canvas.addEventListener("pointerup", (event) => {
    if (pointer?.id !== event.pointerId || !ready || !grid.visible && !placing && !markers.length) return;
    if ((grid.visible || !placing) && pointer.dragged >= 5) return;
    const bounds = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1,
      1 - (event.clientY - bounds.top) / bounds.height * 2), camera);
    if (!grid.visible && !placing) {
      const marker = ray.intersectObjects(markers)[0]?.object;
      if (marker) canvas.dispatchEvent(new CustomEvent("model-waypoint", { detail: marker.userData.waypoint }));
      return;
    }
    const hit = ray.intersectObjects([water, land])[0];
    if (!hit) return;
    const x = hit.point.x + 2, y = hit.point.z + 1;
    if (grid.visible) cell(x, y);
    else canvas.dispatchEvent(new CustomEvent("model-place", { detail: { x, y } }));
  }, opts);
  for (const kind of ["pointercancel", "lostpointercapture", "pointerup"]) {
    canvas.addEventListener(kind, (event) => { pointer = null; pinch.delete(event.pointerId); spread = 0; }, opts);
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
    forecast(heightM, point) {
      forecast(heightM, point);
      changed = true;
    },
    use(state, log = state.obstacle) {
      if (disposed) return;
      changed = true;
      const terrainChanged = !live || !field || field.cols !== state.cols || state.time < field.time;
      field = state;
      if (terrainChanged) replace(land, surfaceGeometry(state, true));
      const surface = surfaceGeometry(state);
      const vertices = surface.attributes.position.array;
      if (live && !media.matches && previousPositions?.length === vertices.length && !terrainChanged) {
        blend = { start: performance.now(), from: previousPositions, target: vertices.slice() };
      } else blend = null;
      previousPositions = vertices.slice();
      replace(water, surface);
      if (!live || grid.visible || terrainChanged) {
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
    effects({ stakes = [], flow = 0, ghost = false, gateOpen = false, limit } = {}) {
      wheelSpeed = flow * 12;
      staffs.forEach((staff, index) => {
        const at = stakes[index];
        staff.visible = Boolean(at);
        if (!at || !field) return;
        const col = Math.min(field.cols - 1, Math.max(0, Math.floor(at[0] / 4 * field.cols)));
        const row = Math.min(field.rows - 1, Math.max(0, Math.floor(at[1] / 2 * field.rows)));
        staff.position.set(at[0] - 2, stretch * field.bed[row * field.cols + col], at[1] - 1);
        staff.userData.alarm.visible = Boolean(limit);
        if (limit) staff.userData.alarm.position.y = Math.max(.02, stretch * limit - staff.position.y);
      });
      water.material.uniforms.lens.value = Number(grid.visible);
      water.material.uniforms.ghost.value = Number(ghost);
      lock.position.y = gateOpen ? .41 : .17;
      changed = true;
    },
    place(active, rotate = false) {
      placing = active;
      turning = rotate;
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
