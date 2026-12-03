export const valleySize = { width: 1600, height: 800, cell: 10, cols: 160, rows: 80 };
export const places = {
  bridge: [365, 399], mill: [695, 487], village: [1185, 463],
  basin: [950, 250], gate: [870, 290]
};
export const days = [
  { title: "Osservare", end: 8040, yellowDepth: 2.4, window: 3600,
    objective: "Suona la campana nei 60 minuti prima che l’acqua raggiunga la tacca gialla." },
  { title: "La pendenza", end: 8040, redDepth: 2.85, reserveDepth: 2.18, gateDelay: 1200,
    objective: "Riempi il bacino fino alla riserva e chiudi la paratoia prima della tacca rossa." }
];

export function riverY(x) {
  return 400 + 26 * Math.sin((x - 250) / 170) + 10 * Math.sin(x / 77);
}
export function basinDistance(x,y) {
  return Math.hypot((x - 950) / 105, (y - 250) / 75);
}
export function terrainAt(x, y) {
  const dist = Math.abs(y - riverY(x));
  const plain = 8 - .0009 * x;
  const hill = Math.max(0, (dist - 130) / 260);
  const relief = (39 + 11 * Math.sin(x / 210) ** 2) * Math.min(1.05, hill) ** 2;
  const trench = 3.55 * Math.max(0, Math.min(1, (15 - dist) / 5));
  const basin = 3.65 * Math.max(0, Math.min(1, (1.14 - basinDistance(x,y)) / .22));
  const terrace = 1.7 * Math.max(0, 1 - Math.hypot((x-1185)/160,(y-486)/90));
  const race = x > 560 && x < 820 ? 1.65 * Math.max(0,1-Math.abs(y-riverY(x)-62)/12) : 0;
  return plain + relief + terrace - Math.max(trench,basin,race);
}
export function cellAt(x,y) {
  return Math.max(0,Math.min(79,Math.floor(y/10))) * 160 + Math.max(0,Math.min(159,Math.floor(x/10)));
}
export const gauges = {
  bridge: [places.bridge[0], riverY(places.bridge[0])],
  village: [places.village[0], riverY(places.village[0])],
  mill: [places.mill[0], riverY(places.mill[0])],
  basin: places.basin
};
