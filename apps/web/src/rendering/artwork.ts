export function oval(c: CanvasRenderingContext2D, color: string, x: number, y: number, rx: number, ry: number, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  c.fillStyle = color;
  c.fill();
}

export function forest(c: CanvasRenderingContext2D, width: number, height: number) {
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#bdddd0');
  sky.addColorStop(1, '#f7e5b7');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  const sunX = width * .78;
  const glow = c.createRadialGradient(sunX, 97, 42, sunX, 97, 145);
  glow.addColorStop(0, '#fff0bd9e');
  glow.addColorStop(1, '#fff0bd00');
  c.fillStyle = glow;
  c.fillRect(sunX - 160, 0, 320, 250);
  oval(c, '#f9edc3', sunX, 97, 46, 46);
  for (const [x, y, scale] of [[width * .11, 78, 1], [width * .34, 117, .65], [width * .89, 155, .8]] as const) {
    oval(c, '#eff3d9aa', x, y, 65 * scale, 10 * scale);
    oval(c, '#eff3d9aa', x - 12 * scale, y - 10 * scale, 32 * scale, 14 * scale);
  }
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = ['#9bbcaf', '#7da79a', '#527f70'][layer]!;
    c.beginPath();
    c.moveTo(0, height);
    for (let x = 0; x <= width; x += 16)
      c.lineTo(x, 230 + layer * (height / 7.5) + Math.sin(x / 132 + layer) * 55 + Math.cos(x / 61) * 12);
    c.lineTo(width, height);
    c.fill();
    for (let i = 0; i <= width / 48; i++) {
      const x = 7 + i * 48 + (i * 13 + layer * 19) % 25;
      const bottom = 300 + layer * (height / 7.4) + Math.sin(x / 132 + layer) * 46;
      const top = bottom - 65 - (i * 23) % 92;
      c.beginPath();
      c.moveTo(x, top);
      for (let j = 0; j < 3; j++) {
        c.lineTo(x + 13 + j * 7, top + (bottom - top) * (.44 + .21 * j));
        c.lineTo(x + 7, top + (bottom - top) * (.43 + .21 * j));
      }
      c.lineTo(x + 4, bottom);
      c.lineTo(x - 4, bottom);
      c.lineTo(x - 31, top + (bottom - top) * .86);
      c.lineTo(x - 11, top + (bottom - top) * .67);
      c.lineTo(x - 23, top + (bottom - top) * .66);
      c.lineTo(x - 7, top + (bottom - top) * .45);
      c.lineTo(x - 16, top + (bottom - top) * .45);
      c.fill();
    }
  }
}

export function beaver(c: CanvasRenderingContext2D, x: number, y: number, blink: boolean, alert: boolean) {
  c.save();
  c.translate(x, y);
  oval(c, '#253b354d', 14, -4, 45, 6);
  oval(c, '#4e382f', 32, alert ? -16 : -11, 34, 11, alert ? -.38 : -.22);
  for (let i = 0; i < 4; i++) oval(c, '#715044', 27 + 7*i, -14, 1, 7, -.4);
  oval(c, '#643d2a', 5, -26, 33, 29, -.17);
  oval(c, '#b36e44', 4, -27, 28, 24, -.17);
  oval(c, '#693e2a', -16, -58, 9, 10);
  oval(c, '#d58a60', -16, -58, 5, 6);
  oval(c, '#985837', -24, -40, 22, 21, .1);
  oval(c, '#edbc83', -33, -32, 13, 9);
  oval(c, '#302722', -43, -36, 6, 4);
  oval(c, '#251f1b', -29, -46, 3.2, blink ? 0.8 : 4);
  if (!blink) oval(c, '#fff3d4', -30, -47, 1, 1);
  c.fillStyle = '#fff3d4';
  c.fillRect(-39, -28, 8, 8);
  c.fillStyle = '#aa7852';
  c.fillRect(-36, -28, 1, 8);
  oval(c, '#70442e', -12, -9, 12, 6);
  oval(c, '#d1966b', 8, -23, 16, 11, -.25);
  oval(c, '#875435', -13, -17, 8, 11, -.65);
  oval(c, '#d89572', -26, -36, 4, 2);
  for (const [dx, dy] of [[-33,-35], [-30,-33], [-36,-32]] as const)
    oval(c, '#9a6246', dx, dy, 0.9, 0.9);
  c.restore();
}

export function collectible(c: CanvasRenderingContext2D, index: number, x: number, y: number, collected: boolean) {
  oval(c, collected ? '#d3ec9f' : '#fff1be', x, y, 16, 16);
  if (collected) {
    c.strokeStyle = '#265745';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 6, y);
    c.lineTo(x - 1, y + 5);
    c.lineTo(x + 7, y - 5);
    c.stroke();
  } else if (index === 0) {
    oval(c, '#b97743', x, y + 3, 6, 8);
    oval(c, '#72472d', x, y - 3, 8, 4);
  } else if (index === 1) {
    oval(c, '#538443', x, y, 6, 11, .65);
    c.strokeStyle = '#e5e3a9';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x - 5, y + 7);
    c.lineTo(x + 5, y - 7);
    c.stroke();
  } else {
    oval(c, '#8a5133', x, y, 7, 10);
    for (let i = 0; i < 3; i++) oval(c, '#d69960', x, y - 5 + i * 5, 4, 1.4);
  }
}

