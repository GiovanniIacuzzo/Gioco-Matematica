import { contains } from "../core/geometry.mjs";
import { twoPointers } from "./camera.mjs";

export function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

export function bindMapInput({
  canvas, handle, camera, state, read, renderControls, renderMap, renderLesson,
  showCandidate, finishCandidate, cancelGesture, pick, rotateBy, apply, timeline, centerPoint
}) {
  const pointers = new Map();
  const touchPoints = new Map();
  let interaction;

  canvas.addEventListener("pointerdown", (event) => {
    const { phase, map, game, card, surveyArmed } = read();
    if (event.button !== 0) return;
    state.keyboard = false;
    state.point = map.point(event);
    pointers.set(event.pointerId, state.point);
    touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      if (interaction?.kind === "move" && state.selected >= 0 && !card.angleTask) {
        const log = state.candidate?.log ?? game.placement()[state.selected];
        const [a, b] = pointers.values();
        interaction = { kind: "twist", log, angle: Math.atan2(b.y - a.y, b.x - a.x) };
      } else {
        const start = twoPointers(touchPoints.values());
        interaction = { kind: "pinch", start, last: start, width: camera.width() };
        state.candidate = null;
      }
      return;
    }
    if (pointers.size > 2) return;
    if (surveyArmed && phase !== "running") {
      interaction = { kind: "tap", id: event.pointerId };
      return;
    }
    const hit = phase === "running" ? -1 : game.placement().findIndex((log) => contains(log, state.point.x, state.point.y, 4));
    if (hit >= 0) {
      state.selected = hit;
      renderControls();
    }
    interaction = { kind: hit < 0 ? "tap" : "move", id: event.pointerId, point: state.point,
      log: game.placement()[hit], clientX: event.clientX, clientY: event.clientY };
    renderMap();
    renderLesson();
  });

  canvas.addEventListener("pointermove", (event) => {
    const { map, screen, grid, vectors, surveyArmed } = read();
    if (!map || screen !== "play") return;
    state.point = map.point(event);
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, state.point);
      touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (interaction?.kind === "pinch" && touchPoints.size === 2) {
      const c = twoPointers(touchPoints.values());
      const { last, start, width } = interaction;
      camera.pan(c.x - last.x, c.y - last.y);
      camera.zoom(width * c.distance / Math.max(12, start.distance), c.x, c.y);
      interaction.last = c;
      return;
    }
    if ((interaction?.kind === "tap" || interaction?.kind === "pan") && !surveyArmed &&
        interaction.id === event.pointerId &&
        Math.hypot(event.clientX - interaction.clientX, event.clientY - interaction.clientY) >= 5) {
      camera.pan(event.clientX - interaction.clientX, event.clientY - interaction.clientY);
      interaction = { kind: "pan", id: event.pointerId, clientX: event.clientX, clientY: event.clientY };
      return;
    }
    if (interaction?.kind === "twist" && pointers.size === 2) {
      const [a, b] = pointers.values();
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      showCandidate({ ...interaction.log, angle: normalizeAngle(interaction.log.angle + angle - interaction.angle) }, state.selected);
    } else if (interaction?.kind === "move" && interaction.id === event.pointerId &&
        (state.candidate || Math.hypot(event.clientX - interaction.clientX, event.clientY - interaction.clientY) >= 3)) {
      const { log, point: start } = interaction;
      showCandidate({ ...log, x: log.x + state.point.x - start.x, y: log.y + state.point.y - start.y }, state.selected);
    } else if (grid || vectors) {
      renderMap();
      renderLesson();
    }
  });

  canvas.addEventListener("pointerup", (event) => {
    const { map, phase } = read();
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    touchPoints.delete(event.pointerId);
    const prior = interaction;
    interaction = null;
    if (!prior || ["pan", "pinch"].includes(prior.kind)) return;
    if (prior.kind === "tap" && phase !== "running") pick(map.point(event));
    else finishCandidate();
  });
  canvas.addEventListener("pointercancel", cancelGesture);
  canvas.addEventListener("wheel", (event) => {
    const { card, phase } = read();
    if (event.ctrlKey && event.deltaY) {
      event.preventDefault();
      camera.zoom(camera.width() * (event.deltaY > 0 ? 0.90 : 1.10), event.clientX, event.clientY);
      return;
    }
    if (state.selected < 0 || card.angleTask || phase === "running" || !event.deltaY) return;
    event.preventDefault();
    if (state.candidate) return;
    rotateBy(Math.sign(event.deltaY) * Math.PI / (event.shiftKey ? 72 : 12));
  }, { passive: false });

  handle.addEventListener("pointerdown", (event) => {
    const { game, map, phase } = read();
    if (state.selected < 0 || phase === "running" || event.button !== 0) return;
    const log = game.placement()[state.selected];
    const start = map.point(event);
    interaction = { kind: "handle", id: event.pointerId, log, angle: Math.atan2(start.y - log.y, start.x - log.x) };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    const { map } = read();
    if (interaction?.kind !== "handle" || interaction.id !== event.pointerId) return;
    const { angle, log } = interaction;
    const position = map.point(event);
    const delta = Math.atan2(position.y - log.y, position.x - log.x) - angle;
    showCandidate({ ...log, angle: normalizeAngle(log.angle + delta) }, state.selected);
  });
  handle.addEventListener("pointerup", (event) => {
    if (interaction?.kind !== "handle" || interaction.id !== event.pointerId) return;
    interaction = null;
    if (state.candidate) finishCandidate();
    else rotateBy(Math.PI / 12);
  });
  handle.addEventListener("pointercancel", cancelGesture);
  handle.addEventListener("click", (event) => { if (!event.detail) rotateBy(Math.PI / 12); });

  canvas.addEventListener("keydown", (event) => {
    const { phase, game, level } = read();
    if (phase === "running") return;
    const step = event.shiftKey ? 1 : 10;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[event.key]) {
      event.preventDefault();
      state.keyboard = true;
      const [dx, dy] = moves[event.key];
      state.point = { x: Math.max(0, Math.min(level.width, state.point.x + dx)), y: Math.max(0, Math.min(level.height, state.point.y + dy)) };
      if (event.altKey && state.selected >= 0) {
        const log = game.placement()[state.selected];
        apply(() => game.moveLog(state.selected, log.x + dx, log.y + dy), state.selected);
      } else {
        centerPoint(state.point);
        renderMap();
        renderLesson();
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      state.keyboard = true;
      pick(state.point);
    }
  });
  document.addEventListener("keydown", (event) => {
    const { screen, phase, game } = read();
    if (screen !== "play" || document.querySelector("dialog[open]") || event.target.matches("input, textarea")) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (key === "z" || key === "y")) {
      event.preventDefault();
      timeline(key === "z" && !event.shiftKey);
    } else if (["q", "e", "r"].includes(key)) {
      event.preventDefault();
      rotateBy((key === "q" ? -1 : 1) * Math.PI / (event.shiftKey ? 72 : 12));
    } else if (key === "delete" && state.selected >= 0 && phase !== "running") {
      event.preventDefault();
      apply(() => game.removeLog(state.selected), -1);
    }
  });

  return {
    clear() {
      interaction = null;
      pointers.clear();
      touchPoints.clear();
    }
  };
}
