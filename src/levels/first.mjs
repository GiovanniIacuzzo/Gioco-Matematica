const spring = { x: 65, y: 232, bed: 6.5 };
const fork = { x: 228, y: 232, bed: 5.4 };
const near = { x: 793, y: 365, bed: 1.1 };
const split = { x: 413, y: 137, bed: 4.1 };
const intake = { x: 580, y: 160, bed: 2.8 };
const bypass = { x: 592, y: 57, bed: 2.8 };
const far = { x: 793, y: 133, bed: 1 };
const reach = (from, to, radius) => ({ from, to, radius });

export const firstLevel = {
  title: "La biforcazione",
  width: 900,
  height: 460,
  cellSize: 10,
  maxLogs: 2,
  log: { length: 68, width: 18, angle: Math.PI / 2 },
  step: 0.05,
  steps: 240,
  hydraulics: { cellArea: 8, conductance: 35.2 },
  source: { ...spring, radius: 25, rate: 20, label: "Sorgente" },
  terrain: [
    reach(spring, fork, 28),
    reach(fork, near, 26),
    reach(fork, split, 28),
    reach(split, intake, 26),
    reach(split, bypass, 24),
    reach(intake, far, 26),
    reach(bypass, far, 24)
  ],
  outlets: [
    { ...near, id: "near", label: "Mulino vicino", radius: 29, kind: "mill", rate: 55, weight: 1 },
    { ...far, id: "far", label: "Mulino lontano", radius: 29, kind: "mill", rate: 55, weight: 3 },
    { ...intake, id: "intake", label: "Presa", radius: 28, kind: "capture", rate: 6, weight: 1 }
  ]
};
