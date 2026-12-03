export function createCamera(viewport, world) {
  function zoom(width, centerX, centerY) {
    const bounds = viewport.getBoundingClientRect();
    const relativeX = centerX - bounds.left;
    const relativeY = centerY - bounds.top;
    const old = world.clientWidth;
    const next = Math.max(viewport.clientWidth, Math.min(2300, width));
    if (Math.abs(next - old) < 1) return;
    const x = (viewport.scrollLeft + relativeX) / old;
    const y = (viewport.scrollTop + relativeY) / old;
    world.style.minWidth = "0";
    world.style.width = `${next}px`;
    viewport.scrollLeft = x * next - relativeX;
    viewport.scrollTop = y * next - relativeY;
  }

  return {
    reset() {
      world.style.width = "";
      world.style.minWidth = "";
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
    },
    width: () => world.clientWidth,
    pan(dx, dy) {
      viewport.scrollLeft -= dx;
      viewport.scrollTop -= dy;
    },
    zoom,
    step(factor) {
      const bounds = viewport.getBoundingClientRect();
      zoom(world.clientWidth * factor, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    },
    fit() {
      const bounds = viewport.getBoundingClientRect();
      zoom(viewport.clientWidth, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    }
  };
}

export function twoPointers(points) {
  const [a, b] = points;
  return { distance: Math.hypot(b.x - a.x, b.y - a.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
