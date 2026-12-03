import { pixelSize } from "./landscape.mjs";

export function locateFixtures(level) {
  return [...level.sources, ...level.outlets].map((node) => {
    const reach = level.terrain.find(({ from, to }) => {
      const end = node.kind ? to : from;
      return end.x === node.x && end.y === node.y;
    });
    const angle = reach ? Math.atan2(reach.to.y - reach.from.y, reach.to.x - reach.from.x) : 0;
    return { ...node, angle, x: node.x / pixelSize, y: node.y / pixelSize };
  });
}

function block(context, color, x, y, width, height) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function drawMill(context, rate, turn) {
  const tile = (color, ...bounds) => block(context, color, ...bounds);
  tile("#344237", -13, -11, 29, 22);
  tile("#c69363", -12, -9, 25, 16);
  tile("#f2cfa0", -11, -7, 22, 12);
  tile("#62342e", -14, -13, 30, 10);
  tile("#a8543e", -13, -14, 28, 8);
  tile("#cd784e", -12, -13, 26, 2);
  tile("#813e32", -13, -7, 28, 2);
  for (let x = -10; x < 13; x += 6) tile("#9b4d38", x, -10, 4, 1);
  tile("#473529", 2, -2, 5, 9);
  tile("#354b48", -8, -1, 5, 4);
  tile("#e6bc7e", -7, 0, 3, 1);
  tile("#885c46", -8, -17, 4, 5);
  tile("#b28660", -8, -17, 4, 1);
  context.save();
  context.translate(-9, 10);
  for (let i = 0; i < 32; i += 1) {
    const a = i * Math.PI / 16;
    tile(i < 15 ? "#6e4532" : "#b17b51", Math.round(7 * Math.cos(a)), Math.round(7 * Math.sin(a)), 2, 2);
  }
  for (let i = 0; i < 6; i += 1) {
    const angle = turn + i * Math.PI / 3;
    for (let r = 1; r < 8; r += 1) {
      tile(r > 5 ? "#e1a666" : "#895b40", Math.round(r * Math.cos(angle)), Math.round(r * Math.sin(angle)), 2, 1);
    }
  }
  tile("#f0c083", -1, -1, 3, 3);
  if (rate > 0.1) tile("#c4eee0", -7, 5, 3, 1);
  context.restore();
}

function drawIntake(context, node, rate, turn, wetPixel) {
  const side = Math.cos(node.angle) >= 0 ? 1 : -1;
  const dx = -Math.sin(node.angle) * side;
  const dy = Math.cos(node.angle) * side;
  for (let i = 1; i < 21; i += 1) {
    const x = Math.round(node.x + dx * i);
    const y = Math.round(node.y + dy * i);
    block(context, "#524437", x - 3, y - 2, 7, 5);
    block(context, i % 3 ? "#9b7955" : "#ba9565", x - 2, y - 1, 5, 3);
  }
  const bankX = Math.round(node.x + dx * 19);
  const bankY = Math.round(node.y + dy * 19);
  block(context, "#514236", bankX - 6, bankY - 5, 13, 11);
  block(context, "#b08a5e", bankX - 5, bankY - 5, 11, 8);
  block(context, "#d0ad73", bankX - 4, bankY - 4, 9, 1);
  block(context, "#5c4938", bankX - 2, bankY - 2, 5, 4);
  const x = Math.round(node.x);
  const y = Math.round(node.y);
  block(context, "#3b3d36", x - 6, y - 5, 13, 11);
  block(context, "#526769", x - 5, y - 4, 11, 9);
  for (let i = -4; i <= 4; i += 2) block(context, "#b8aa85", x + i, y - 4, 1, 9);

  if (rate < 0.05) return;
  for (let p = 0; p < 25; p += 1) {
    const a = turn + p * 0.35;
    const r = 13 - p * 0.24;
    wetPixel(x + Math.cos(a) * r, y + Math.sin(a) * r, p % 3 ? "#85c7bd" : "#c5eadd");
  }
}

function drawSpringRocks(context, node) {
  const dx = Math.cos(node.angle);
  const dy = Math.sin(node.angle);
  for (const [along, side, size] of [[-8, -7, 5], [-10, -2, 6], [-9, 4, 5], [-6, 8, 4], [-4, -10, 4]]) {
    const x = Math.round(node.x + along * dx - side * dy);
    const y = Math.round(node.y + along * dy + side * dx);
    block(context, "#354742", x - size - 1, y - size + 1, 2 * size + 3, 2 * size);
    block(context, "#566664", x - size, y - size, 2 * size, 2 * size - 1);
    block(context, "#7b8b79", x - size + 1, y - size + 1, size, 2);
    block(context, "#6f8d54", x - size + 2, y - size, size, 2);
    block(context, "#a2a964", x - size + 3, y - size, 2, 1);
  }
}

function drawSpringWater(node, rate, time, wetPixel) {
  const dx = Math.cos(node.angle);
  const dy = Math.sin(node.angle);
  if (!rate) return;
  for (let band = 0; band < 3; band += 1) {
    const phase = ((time * (0.0007 + rate * 0.00006) + band / 3) % 1);
    const along = phase * (18 + rate * 0.55) - 5;
    const radius = 3 + phase * 7;
    for (let side = -radius; side <= radius; side += 1) {
      const front = along + 2 * (1 - (side / radius) ** 2);
      wetPixel(node.x + front * dx - side * dy, node.y + front * dy + side * dx,
        band === 0 ? "#cbefdb" : "#88ccbf");
    }
  }
}

export function paintFixtures(context, fixtures, { time, turn, rates, sourceRate, wetPixel }) {
  for (const node of fixtures) {
    const { x, y, id, kind } = node;
    const rate = rates.get(id) ?? 0;
    if (kind === "mill") {
      context.save();
      context.translate(Math.round(x), Math.round(y - 4));
      drawMill(context, rate, turn.get(id) ?? 0);
      context.restore();
    } else if (kind === "capture") {
      drawIntake(context, node, rate, turn.get(id) ?? 0, wetPixel);
    } else {
      drawSpringWater(node, sourceRate > 0 ? node.rate : 0, time, wetPixel);
    }
  }
}

export function paintLandmarks(context, fixtures, labels) {
  for (const node of fixtures) {
    const { x, y, label, kind } = node;
    if (!kind) drawSpringRocks(context, node);
    if (!labels) continue;
    const caption = kind === "mill" ? `${label} ×${node.weight}` : label;
    const labelY = y + (kind === "capture" ? (y > 140 ? -22 : 29) : -25);
    context.font = "bold 9px system-ui, sans-serif";
    context.textAlign = kind === "mill" ? "right" : kind === "capture" ? "center" : "left";
    context.strokeStyle = "#283b2d";
    context.lineWidth = 3;
    context.lineJoin = "round";
    context.strokeText(caption, x, labelY);
    context.fillStyle = "#fff0ce";
    context.fillText(caption, x, labelY);
  }
}
