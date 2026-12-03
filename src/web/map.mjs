import { contains } from "../core/geometry.mjs";
import { locateFixtures, paintFixtures, paintLandmarks } from "./fixtures.mjs";
import { createLandscape, pixelSize } from "./landscape.mjs";

function drawLog(context, log, outline, invalid, stressed = false) {
  const { x, y, angle, length, width } = log;
  context.save();
  context.translate(x / pixelSize, y / pixelSize);
  context.rotate(angle);
  context.scale(length / (34 * pixelSize), width / (9 * pixelSize));
  context.translate(-17, -4.5);
  const rect = (color, ...bounds) => {
    context.fillStyle = color;
    context.fillRect(...bounds);
  };
  rect("#39261e", 0, 0, 34, 9);
  rect("#835134", 1, 1, 32, 7);
  rect("#b57a47", 5, 1, 24, 2);
  rect("#603b29", 5, 6, 24, 2);
  for (const [left, row, span] of [[6, 4, 8], [17, 3, 10], [11, 6, 9], [22, 5, 6]]) {
    rect("#452e24", left, row, span, 1);
    rect("#a56b43", left, row + 1, span - 1, 1);
  }
  for (const left of [1, 29]) {
    rect("#dca465", left, 1, 4, 7);
    rect("#a86e3d", left + 1, 2, 2, 5);
    rect("#f3c384", left + 1, 3, 1, 3);
  }
  if (stressed) {
    for (const [x, y] of [[15, 1], [16, 2], [17, 3], [16, 4], [17, 5], [18, 6], [18, 7]]) {
      rect("#31251f", x, y, 1, 1);
    }
  }
  if (outline) {
    context.strokeStyle = "#252b25";
    context.lineWidth = 3;
    context.strokeRect(-2, -2, 38, 13);
    context.strokeStyle = outline;
    context.lineWidth = 1;
    context.strokeRect(-2, -2, 38, 13);
  }
  if (invalid) {
    for (let i = 0; i < 5; i += 1) {
      rect(outline, 15 + i, 2 + i, 1, 1);
      rect(outline, 19 - i, 2 + i, 1, 1);
    }
  }
  context.restore();
}

function collectWakes({ cols, cellSize, depth, flowX, flowY }) {
  const result = [];
  for (let i = 0; i < depth.length; i += 1) {
    const rate = Math.hypot(flowX[i], flowY[i]);
    if (depth[i] < 0.00055 || rate < 0.035 || i % 7 === 0) continue;
    result.push({
      x: (i % cols + 0.5) * cellSize / pixelSize,
      y: (Math.floor(i / cols) + 0.5) * cellSize / pixelSize,
      dx: flowX[i] / rate, dy: flowY[i] / rate, rate,
      offset: ((i * 37) % 97) / 97
    });
  }
  return result;
}

export function createMap(canvas, level, chapter = 0, labels = true) {
  const context = canvas.getContext("2d");
  const buffer = document.createElement("canvas");
  const width = buffer.width = Math.ceil(level.width / pixelSize);
  const height = buffer.height = Math.ceil(level.height / pixelSize);
  const pixels = buffer.getContext("2d");
  const landscape = createLandscape(pixels, level, width, height, chapter);
  const fixtures = locateFixtures(level);
  const turn = new Map();
  let rates = new Map();
  let streamTime = 0;
  let previousStateTime = 0;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const rocks = new Image();
  let scene;
  let dirty = false;
  let wakes = [];
  let lastFrame = 0;

  function wetPixel(x, y, color) {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || px >= width || py < 0 || py >= height || !landscape.wet[py * width + px]) return;
    pixels.fillStyle = color;
    pixels.fillRect(px, py, 1, 1);
  }

  function drawWakes(now) {
    for (const { x, y, dx, dy, rate, offset, foam } of wakes) {
      const phase = motion.matches ? 0.5 : (offset + now * (0.00055 + Math.min(rate, 4) * 0.00025)) % 1;
      const travel = (phase - 0.5) * 10;

      const opacity = 0.18 + Math.min(0.52, rate * 0.25);
      pixels.globalAlpha = opacity * (0.35 + 0.65 * Math.sin(Math.PI * phase));
      const length = foam ? 5 : rate > 0.45 ? 4 : 3;
      for (let p = 0; p < length; p += 1) {
        wetPixel(x + dx * (travel - p), y + dy * (travel - p), foam ? "#f2fae4" : "#ccf4e3");
        if (foam && p % 2 === 0) wetPixel(x - dy + dx * (travel - p), y + dx + dy * (travel - p), "#b5e9d8");
      }
    }
    pixels.globalAlpha = 1;
  }

  function paintTools() {
    const { grid, vectors, point, keyboard, marker, survey } = scene.tools ?? {};
    const sx = canvas.width / level.width;
    const sy = canvas.height / level.height;
    context.save();
    context.setTransform(sx, 0, 0, sy, 0, 0);
    if (grid) {
      context.strokeStyle = "#e7f8d67a";
      context.fillStyle = "#172f27";
      context.font = "bold 12px monospace";
      context.lineWidth = 1;
      const bounds = canvas.getBoundingClientRect();
      const stage = canvas.closest(".stage");
      const masks = stage ? [...stage.querySelectorAll(".hud, .mission-bar")].map((node) => node.getBoundingClientRect()) : [];
      function label(value, x, y) {
        const px = bounds.left + x / level.width * bounds.width;
        const py = bounds.top + y / level.height * bounds.height;
        const right = px + 31 / level.width * bounds.width;
        const bottom = py + 16 / level.height * bounds.height;
        if (masks.some((mask) => px < mask.right && right > mask.left && py < mask.bottom && bottom > mask.top)) return;
        context.fillStyle = "#172f27";
        context.fillRect(x, y, 31, 16);
        context.fillStyle = "#fff3d4";
        context.fillText(value, x + 3, y + 12);
      }
      for (let x = 0; x < level.width; x += 50) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, level.height); context.stroke();
        if (x > 0) label(x, x + 2, 128);
      }
      for (let y = 0; y < level.height; y += 50) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(level.width, y); context.stroke();
        label(y, 4, y === 0 ? 128 : y + 2);
      }
    }
    if (vectors) {
      context.strokeStyle = "#e6ffe5";
      context.lineWidth = 1.5;
      for (let i = 0; i < wakes.length; i += 1) {
        const { x, y, dx, dy, rate } = wakes[i];
        if (i % 3 || rate < 0.07) continue;
        context.save();
        context.translate(x * pixelSize, y * pixelSize);
        context.rotate(Math.atan2(dy, dx));
        const length = Math.min(13, 5 + rate * 2);
        context.beginPath();
        context.moveTo(-2, 0); context.lineTo(length, 0);
        context.lineTo(length - 4, -3); context.moveTo(length, 0); context.lineTo(length - 4, 3);
        context.stroke();
        context.restore();
      }
    }
    for (const zone of level.forbidden ?? []) {
      context.fillStyle = "#342c248a";
      context.strokeStyle = "#ffe1aa";
      context.lineWidth = 2;
      context.setLineDash([3, 3]);
      context.beginPath();
      context.arc(zone.x, zone.y, zone.radius, 0, 2 * Math.PI);
      context.fill();
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = "#fff1d2";
      context.font = "bold 12px system-ui";
      context.textAlign = "center";
      context.fillText(zone.label ?? "Zona protetta", zone.x, zone.y - zone.radius - 6);
    }
    if (survey) {
      context.strokeStyle = "#d9ffce";
      context.setLineDash([5, 6]);
      context.lineWidth = 2;
      context.beginPath();
      context.arc(survey.x, survey.y, 85, 0, 2 * Math.PI);
      context.stroke();
      context.setLineDash([]);
    }
    const selectedLog = scene.candidate?.log ?? scene.logs[scene.selected];
    if (grid && selectedLog) {
      const { x, y, angle, length } = selectedLog;
      const dx = Math.cos(angle) * length / 2;
      const dy = Math.sin(angle) * length / 2;
      context.setLineDash([4, 3]);
      context.strokeStyle = "#ffe99a";
      context.lineWidth = 2;
      context.beginPath(); context.moveTo(x - dx, y - dy); context.lineTo(x + dx, y - dy); context.lineTo(x + dx, y + dy); context.stroke();
      context.setLineDash([]);
    }
    for (const cursor of [marker, keyboard ? point : null]) {
      if (!cursor) continue;
      context.strokeStyle = "#192d25";
      context.lineWidth = 5;
      context.strokeRect(cursor.x - 12, cursor.y - 12, 24, 24);
      context.strokeStyle = "#ffe29b";
      context.lineWidth = 2;
      context.strokeRect(cursor.x - 12, cursor.y - 12, 24, 24);
      context.beginPath(); context.moveTo(cursor.x - 6, cursor.y); context.lineTo(cursor.x + 6, cursor.y);
      context.moveTo(cursor.x, cursor.y - 6); context.lineTo(cursor.x, cursor.y + 6); context.stroke();
    }
    context.restore();
  }

  function paint(now = performance.now()) {
    if (!scene) return;
    dirty = false;
    const elapsed = motion.matches || !lastFrame ? 0 : Math.max(0, Math.min(64, now - lastFrame));
    lastFrame = now;
    streamTime += elapsed;
    for (const [id, rate] of rates) {
      turn.set(id, ((turn.get(id) ?? 0) + elapsed * Math.min(12, rate) * 0.001) % (2 * Math.PI));
    }
    landscape.paint();
    drawWakes(streamTime);
    for (let i = 45; i < wakes.length; i += 125) {
      const wake = wakes[i];
      const glide = ((streamTime * 0.0015 + i) % 8) - 4;
      const x = wake.x + wake.dx * glide;
      const y = wake.y + wake.dy * glide;
      wetPixel(x, y, "#265553");
      wetPixel(x - wake.dx, y - wake.dy, "#4e8d82");
      wetPixel(x - 2 * wake.dx - wake.dy, y - 2 * wake.dy + wake.dx, "#3d726c");
    }
    const frogRock = landscape.rocks.find(({ shore, x }) => shore && x > width * 0.3);
    if (frogRock) {
      const leap = streamTime % 5500 > 5200 ? 2 : 0;
      const x = frogRock.x + 3;
      const y = frogRock.y - 3 - leap;
      pixels.fillStyle = "#304e39";
      pixels.fillRect(x - 2, y + 1, 6, 2);
      pixels.fillStyle = "#a9c46d";
      pixels.fillRect(x - 1, y, 4, 2);
      pixels.fillStyle = "#e3d597";
      pixels.fillRect(x, y, 1, 1);
      pixels.fillRect(x + 2, y, 1, 1);
    }
    if (chapter < 2) {
      for (let i = 0; i < 3; i += 1) {
        const x = 20 + i * 19 + Math.floor((streamTime * 0.009) % Math.max(1, width - 95));
        const y = 27 + i * 8 + Math.round(3 * Math.sin(x / 8));
        const wing = Math.floor(streamTime / 110 + i) % 2 ? -1 : 1;
        pixels.fillStyle = "#2f4939";
        pixels.fillRect(x, y, 3, 1);
        pixels.fillRect(x - 2, y + wing, 2, 1);
        pixels.fillRect(x + 3, y + wing, 2, 1);
      }
    }
    if (chapter === 2) {
      for (let i = 1; i < 7; i += 1) {
        const x = 25 + i * 58 + Math.floor(4 * Math.sin(streamTime * 0.001 + i));
        const y = 18 + (i * 43) % (height - 36);
        pixels.fillStyle = "#dccd83";
        pixels.fillRect(x, y, 1, 1);
      }
    }
    if (rocks.complete && rocks.naturalWidth) {
      pixels.imageSmoothingEnabled = false;
      for (const rock of landscape.rocks) {
        const rockHeight = Math.round(rock.width * rocks.naturalHeight / rocks.naturalWidth);
        pixels.drawImage(rocks, rock.x - Math.floor(rock.width / 2), rock.y - Math.floor(rockHeight / 2), rock.width, rockHeight);
      }
    }
    paintFixtures(pixels, fixtures, {
      time: streamTime, turn, rates, sourceRate: scene.state.time > 0 ? level.source.rate : 0, wetPixel
    });
    if (scene.state.spilled && level.hazards?.flood) {
      const area = level.hazards.flood;
      pixels.fillStyle = "#70b8bca5";
      const r = Math.round(area.radius / pixelSize);
      for (let y = -r; y <= r; y += 3) {
        const half = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)));
        pixels.fillRect(Math.round(area.x / pixelSize) - half, Math.round(area.y / pixelSize) + y, half * 2, 2);
      }
    }
    for (const log of scene.tools?.wrecks ?? []) {
      pixels.fillStyle = "#734b35";
      for (let part = -2; part <= 2; part += 1) {
        const drift = Math.min(7, (scene.state.time - (scene.state.events.find(({ kind }) => kind === "break")?.time ?? 0)) * 4);
        const x = log.x / pixelSize + part * 6 * Math.cos(log.angle) + drift;
        const y = log.y / pixelSize + part * 6 * Math.sin(log.angle) + (part % 2) * 2;
        pixels.fillRect(Math.round(x), Math.round(y), 4, 2);
      }
    }
    for (const [i, log] of scene.logs.entries()) {
      if (!log || i === scene.candidate?.index) continue;
      const stressed = scene.state.stress?.[i] >= 0.75;
      const cue = stressed ? "#ff9f6b" : i === scene.selected ? "#ffe0a2" : null;
      drawLog(pixels, log, cue, false, stressed);
    }
    if (scene.candidate) {
      const { log, invalid } = scene.candidate;
      drawLog(pixels, log, invalid ? "#ff8e76" : "#c8fe9a", invalid);
    }
    for (const log of scene.tools?.solution ?? []) {
      pixels.globalAlpha = 0.65;
      drawLog(pixels, log, "#d4fca6", false);
      pixels.globalAlpha = 1;
    }
    paintLandmarks(pixels, fixtures, labels);
    if (scene.state.events?.some(({ kind }) => kind === "surge")) {
      pixels.fillStyle = "#273c6b37";
      pixels.fillRect(0, 0, width, height);
      pixels.fillStyle = "#b7d5e678";
      const phase = Math.floor(streamTime / 37);
      for (let i = 0; i < 80; i += 1) {
        const x = (i * 97 + phase) % width;
        const y = (i * 137 + phase * 4) % height;
        pixels.fillRect(x, y, 1, 4);
      }
    }
    context.imageSmoothingEnabled = false;
    context.drawImage(buffer, 0, 0, canvas.width, canvas.height);
    paintTools();
  }

  function resize() {
    const { width: cssWidth } = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(cssWidth * ratio));
    canvas.height = Math.max(1, Math.round(cssWidth * level.height / level.width * ratio));
    paint();
  }

  rocks.onload = () => paint();
  rocks.src = new URL("./river-rocks.png", import.meta.url).href;
  const onMotionChange = () => paint();
  motion.addEventListener("change", onMotionChange);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement);
  resize();

  return {
    destroy() {
      scene = null;
      observer.disconnect();
      motion.removeEventListener("change", onMotionChange);
      rocks.onload = null;
    },
    draw(state, logs, selected, candidate, tools) {
      if (scene?.state !== state) {
        landscape.update(state.spatial.depth);
        wakes = collectWakes(state.spatial);
        for (const wake of wakes) {
          const { x, y, dx, dy } = wake;
          const approachesLog = logs.some((log) => log &&
            !contains(log, x * pixelSize, y * pixelSize) &&
            contains(log, (x + dx * 5) * pixelSize, (y + dy * 5) * pixelSize, 2));
          wake.foam = approachesLog || landscape.rocks.some((rock) => rock.shore &&
            Math.hypot(x + dx * 4 - rock.x, y + dy * 4 - rock.y) < rock.width / 2 + 2);
        }
        rates = new Map([...state.mills, ...state.enemies].map(({ id, rate }) => [id, rate]));
        if (state.time < previousStateTime) turn.clear();
        previousStateTime = state.time;
      }
      scene = { state, logs, selected, candidate, tools };
      dirty = true;
    },
    animate(now) {
      if (dirty || (!motion.matches && wakes.length && now - lastFrame >= 1000 / 60 - 1)) paint(now);
    },
    point(event) {
      const bounds = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - bounds.left) * level.width / bounds.width,
        y: (event.clientY - bounds.top) * level.height / bounds.height
      };
    }
  };
}
