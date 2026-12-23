import { Engine } from '../bindings/typescript/engine.ts';
import { Flow, fresh, cost, stroke, points } from '../web/hydro/model.ts';
import { writeFileSync } from 'node:fs';
const engine = await Engine.load(new URL('../../../apps/web/public/wasm/ruscello.js', import.meta.url).href);
const titles = [
  'La prima goccia',
  'La strada migliore',
  'Dividi e conquista',
  'La cascata',
  'Sotto la rupe',
  'Il gomito',
  'Il serpente',
  'La gola',
  'La sorgente',
  'Argini fragili',
  'La casa sul fiume',
  'Il passaggio',
  'La riserva',
  'Metà per uno',
  'Due rive',
  'La falsa simmetria',
  'Tre fontane',
  'La città assetata',
  'Il deflettore',
  'La chiusa',
  'La diga spezzata',
  'Il divisore',
  'La conca',
  'Il collo di bottiglia',
  'Il pendolo',
  'La finestra',
  'Doppia paratia',
  'La corsa',
  'Il delta',
  'Il villaggio',
  'Tre quartieri',
  'La piena',
  'Il grande ingegnere',
];
// Each route is a set of shovel strokes through grid coordinates, top to bottom.
const specs = [
  [[18, 18, 18]],
  [[18, 23, 24]],
  [
    [12, 12, 12],
    [23, 23, 23],
  ],
  [[11, 10, 7]],
  [[24, 21, 15]],
  [[15, 10, 17]],
  [[22, 26, 19]],
  [[12, 17, 24]],
  [[15, 14, 13]],
  [[21, 19, 23]],
  [[12, 15, 20]],
  [[23, 23, 16]],
  [[13, 18, 22]],
  [
    [11, 11, 11],
    [24, 24, 24],
  ],
  [
    [10, 7, 9],
    [20, 23, 29],
  ],
  [
    [14, 9, 13],
    [25, 27, 24],
  ],
  [
    [10, 7, 5],
    [17, 17, 17],
    [24, 27, 30],
  ],
  [
    [11, 8, 7],
    [18, 16, 19],
    [25, 24, 28],
  ],
  [[16, 19, 24]],
  [[21, 16, 14]],
  [
    [11, 8, 9],
    [22, 24, 26],
  ],
  [
    [13, 12, 10],
    [23, 24, 25],
  ],
  [
    [10, 8, 6],
    [17, 18, 16],
    [25, 28, 29],
  ],
  [[17, 15, 12]],
  [[21, 22, 18]],
  [[13, 12, 16]],
  [
    [12, 14, 9],
    [24, 25, 26],
  ],
  [
    [10, 11, 7],
    [18, 19, 17],
    [25, 27, 28],
  ],
  [
    [10, 6, 6],
    [17, 18, 16],
    [24, 27, 28],
  ],
  [
    [10, 10, 12],
    [22, 25, 28],
  ],
  [
    [11, 10, 8],
    [18, 19, 19],
    [25, 26, 25],
  ],
  [
    [13, 9, 7],
    [23, 24, 28],
  ],
  [
    [10, 7, 6],
    [18, 17, 17],
    [25, 27, 29],
  ],
];
const levels = [],
  routes = [];
for (let i = 0; i < 33; i++) {
  const c = i < 3 ? 0 : 1 + Math.floor((i - 3) / 5),
    j = (i + 2) % 5,
    lines = specs[i],
    n = lines.length;
  const l = {
    chapter: c,
    title: titles[i],
    targets: Array(n).fill(100 / n),
    tol: c < 2 ? 8 : c < 5 ? 6 : 5,
    par: 0,
    seconds: c === 5 ? 2.5 + 0.25 * j : 4,
    rocks: [],
    voids: [],
    stars: [],
    red: [],
    moving: [],
    drains: c === 2 ? 9 : c === 6 ? 3 : 0,
    hint: '',
  };
  const route = { paths: [], walls: [], opening: 20, delay: 0 };
  for (const [k, [a, b, d]] of lines.entries()) {
    const r = c >= 3 && k === 1 && j % 2 ? 1 : 2;
    route.paths.push({
      path: [
        [a, 28],
        [b, 19],
        [d, 10],
      ],
      r,
    });
    if (n === 1) l.stars.push([a, 27], [b, 19], [d, 11]);
    else l.stars.push([b, 19]);
  }
  if (n === 2) l.stars.push([lines[0][0], 26]);
  if (i === 32) l.stars.push([18, 26]);
  if (i === 1) l.rocks.push([6, 17, 14, 3]);
  if (i >= 3)
    for (const y of [15, 23]) {
      const xs = lines.map(([a, b, d]) => (b + (y === 15 ? d : a)) / 2);
      const choices = [3, 9, 15, 21, 27, 30].filter((x) => xs.every((z) => Math.abs(x + 1.5 - z) > 5));
      if (choices.length) l.rocks.push([choices[(i + y) % choices.length], y, 4, 2]);
    }
  if (c === 2 || c === 6) l.red.push([i % 2 ? 5 : 30, 19]);
  if (i === 32) {
    l.red = [
      [5, 25],
      [30, 25],
    ];
    l.tol = 3;
  }
  if ([7, 12, 18, 19].includes(i)) l.stars[2] = [lines[0][1], 16];
  if ([20, 28].includes(i)) l.stars[0] = [lines[0][0], 24];
  if (i === 29) l.red = [[4, 24]];
  if (c === 4 || c === 6) {
    l.voids.push([3, 14, 30, 10]);
    for (const [a, b, d] of lines) {
      const dir = d >= b ? -1 : 1;
      route.walls.push([
        [b + dir * 3, 22],
        [Math.round((b + d) / 2) + dir * 3, 15],
      ]);
    }
    if (n === 1) route.opening = 10;
  }
  if (c >= 5) {
    const barrier = (id, row, left, width, travel) => ({
      id,
      row,
      left,
      width,
      travel,
      interval: 0.09 + 0.015 * j,
      phaseSteps: i % travel,
    });
    l.moving.push(barrier(1, 9, 5 + (i % 4), 5 + j, j >= 3 ? 5 : 12));
    if (j >= 3) l.moving.push(barrier(2, 9, 23, 4, 6));
    route.delay = j === 2 ? 0.25 : 0;
  }
  const p = fresh(l);
  p.delay = route.delay;
  p.opening = route.opening;
  for (const { path, r } of route.paths)
    for (let k = 1; k < path.length; k++) stroke(p, path[k - 1], path[k], r);
  for (const [a, b] of route.walls) stroke(p, a, b, 0, true);
  l.par = cost(l, p);
  try {
    const f = new Flow(engine, l, p);
    while (!f.done) f.advance();
    const s = f.s;
    l.targets = s.litres.map((x) => Math.round(x / 5) * 5);
    if (points(l, s, l.par).total !== 100) throw Error('Percorso da correggere');
    console.log(
      i,
      s.litres.join(','),
      s.stars.map(Number).join(''),
      s.wet.map(Number).join(''),
      l.targets.join(','),
      points(l, s, l.par).total,
    );
  } catch (e) {
    throw Error(l.title + ' · ' + e.message);
  }
  levels.push(l);
  routes.push(route);
}
writeFileSync(
  'web/hydro/levels.ts',
  "import type {Level} from './model.ts';\nexport const levels:Level[]=" + JSON.stringify(levels) + ';\n',
);
writeFileSync('tests/hydro-routes.json', JSON.stringify(routes));
