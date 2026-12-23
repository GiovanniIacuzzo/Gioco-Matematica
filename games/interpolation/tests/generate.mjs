import { trace, mod } from './search.mjs';
import { writeFileSync } from 'node:fs';
import { distribute, interpolate, sample, sorted } from '../web/math.ts';
import { Flight } from '../web/physics.ts';
import { target } from '../web/model.ts';
const names = [
  'Prima discesa',
  'La conca',
  'Cambio di passo',
  'Scia dorata',
  'Controcorrente',
  'La valle',
  'Doppia pendenza',
  'Orbita bassa',
  'Il viadotto',
  'Tra due torri',
  'Salto di quota',
  'La strettoia',
  'Ponte sospeso',
  'Meno è meglio',
  'Filo teso',
  'Ripulisci la valle',
  'Il nodo nascosto',
  'Equilibrio',
  'Il bordo ribelle',
  'L’onda lunga',
  'Falsa precisione',
  'La trappola',
  'Effetto Runge',
  'Verso i bordi',
  'Distanze diverse',
  'Nodi gemelli',
  'La distribuzione',
  'Oltre il picco',
  'Vela viola',
  'Il tornante',
  'Due vie',
  'Specchio',
  'Costellazione',
];
const levels = [],
  routes = [];
function add(nodes, opts = {}) {
  const i = levels.length,
    chapter = i < 3 ? 0 : 1 + Math.floor((i - 3) / 5),
    method = opts.method || 'poly';
  const starts = opts.starts || [[opts.flip ? 9 : 1, 9.3]];
  if (opts.flip) nodes = sorted(nodes.map(([x, y]) => [10 - x, y]));
  const fixed = opts.fixed?.map((k) => nodes.at(k)) || [],
    free = nodes.filter((n) => !fixed.includes(n));
  const l = {
    title: names[i],
    chapter,
    methods: opts.methods || [method],
    hint:
      opts.hint ||
      [
        '',
        'Disegna la pista sotto la pallina. Prova a cambiare la pendenza.',
        'I triangoli sono fissi. Muovi i nodi blu per correggere tutta la curva.',
        'La pista funziona già. Elimina i punti superflui e rilancia.',
        'I nodi seguono la traccia tratteggiata. Prova a toglierne alcuni e osserva i bordi.',
        'Confronta le due distribuzioni a parità di nodi. Controlla lo scarto dalla traccia.',
        'Confronta le piste con gli stessi nodi. Ogni pallina segue le stelle del suo colore.',
      ][chapter],
    fixed,
    initial: opts.initial || [],
    par: free.length,
    lanes: [],
    zones: [],
    walls: opts.walls || [],
    target: opts.target,
  };
  if (chapter === 3) {
    let f = interpolate(nodes, method);
    l.initial = sorted(
      nodes.concat(
        [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5]
          .filter((x) => !nodes.some((n) => n[0] === x))
          .slice(0, 12 - nodes.length)
          .map((x) => [x, f(x)]),
      ),
    );
  }
  const paths = trace(nodes, method, starts, l.walls);
  for (const [k, path] of paths.entries()) {
    const start = starts[k],
      dir = start[0] > 5 ? -1 : 1,
      at = (x) => path.find((a) => dir * (a[0] - start[0]) >= x);
    const end = starts.length > 1 ? 3.5 : 7.45;
    if (!at(end) || at(end)[1] < 0.5 || at(end)[1] > 9.6)
      throw Error(i + ' ' + JSON.stringify(nodes) + ' ' + path.at(-1));
    l.lanes.push({
      start,
      stars: (starts.length > 1 ? [0.26, 0.66] : i < 2 ? [0.29, 0.68] : [0.2, 0.43, 0.72]).map((r) =>
        at(r * end),
      ),
      goal: at(end),
    });
    if (i >= 6)
      for (let r of i >= 10 ? [0.34, 0.86] : [0.57]) {
        const [x, y] = at(end * r);
        for (let d of [1, -1, 1.5, -1.5]) {
          if (
            y + d > 0.5 &&
            y + d < 9.5 &&
            paths.every((pp) => pp.every(([a, b]) => Math.hypot(a - x, b - y) > 0.62))
          ) {
            l.zones.push([x, y + d]);
            break;
          }
        }
      }
  }
  for (const p of chapter === 3 ? [nodes, l.initial] : [nodes]) {
    const f = new Flight(mod, l, sample(p, method));
    while (f.running) f.step();
    f.dispose();
    if (!f.balls.every((b) => b.goal && b.seen.every(Boolean))) throw Error('failed ' + i);
  }
  levels.push(l);
  routes.push({ method, nodes: free });
}
const a = [
    [0, 8],
    [10, 3],
  ],
  b = [
    [0, 7],
    [5, 4],
    [10, 6],
  ],
  c = [
    [0, 8],
    [3, 5],
    [6, 4],
    [10, 2],
  ],
  d = [
    [0, 8],
    [5, 4],
    [10, 3],
  ];
add(a, { fixed: [0], hint: 'Clicca su (10, 3) per creare una discesa, poi premi Lancia.' });
add(b, {
  fixed: [0, 2],
  hint: 'Due estremi sono fissi. Aggiungi un nodo in (5, 4) per creare una parabola.',
});
add(c, {
  method: 'line',
  methods: ['line', 'spline', 'poly'],
  fixed: [0, 3],
  hint: 'Prova Segmenti con due nodi in (3, 5) e (6, 4). Poi cambia metodo e confronta.',
});
add([
  [0, 7],
  [10, 4],
]);
add(
  [
    [0, 8],
    [10, 1],
  ],
  { flip: true },
);
add(b);
add(d, { flip: true });
add([
  [0, 6],
  [4, 3],
  [10, 4],
]);
for (const [j, n] of [
  d,
  [
    [0, 8],
    [5, 4],
    [10, 4],
  ],
  c,
  [
    [0, 8],
    [4, 4],
    [10, 5],
  ],
  [
    [0, 7],
    [3, 5],
    [7, 4],
    [10, 2],
  ],
].entries())
  add(n, {
    fixed: j === 2 ? [0, 1, -1] : [0, -1],
    flip: j % 2 === 1,
    walls: [
      [4, 0, 4, 1.8],
      [6.5, 8.9, 6.5, 10],
    ],
  });
for (const [j, n] of [
  a,
  [
    [0, 8],
    [10, 2],
  ],
  b,
  c,
  d,
].entries())
  add(n, { flip: j % 2 === 1 });
for (let j = 0; j < 10; j++) {
  const t = j === 5 ? [8, -0.52, 2] : [8 + (j % 3) * 0.2, -0.52 - (j % 2) * 0.04, 2 - 0.1 * (j % 4)],
    f = (x) => target({ target: t }, x);
  let ok = false;
  for (const count of [[5, 4, 6, 9, 8, 7, 9, 13, 7, 9][j], 5, 7, 9]) {
    try {
      add(distribute(count, j >= 5, f), {
        target: t,
        initial: distribute([7, 11, 7, 12, 11, 7, 9, 13, 11, 15][j], false, f).slice(1, -1),
        fixed: [0, -1],
      });
      ok = true;
      break;
    } catch (e) {
      console.log(e.message.slice(0, 35));
    }
  }
  if (!ok) throw Error('no target');
}
for (const [j, n] of [
  c,
  [
    [0, 8],
    [3, 4],
    [6, 3],
    [10, 5],
  ],
  [
    [0, 8],
    [5, 3],
    [10, 8],
  ],
  [
    [0, 8],
    [3, 5],
    [7, 4],
    [10, 7],
  ],
  [
    [0, 8],
    [2, 6],
    [5, 4],
    [8, 6],
    [10, 8],
  ],
].entries()) {
  add(n, {
    methods: ['spline', 'line', 'poly'],
    method: j % 2 ? 'line' : 'spline',
    fixed: j === 4 ? [2] : [0, -1],
    starts:
      j < 2
        ? undefined
        : [
            [1, 9.3],
            [9, 9.3],
          ],
    walls: [[5, 0, 5, 2.5]],
  });
}
writeFileSync(
  'web/levels.ts',
  "import type {Level} from './model.ts';\nexport const levels:Level[]=" + JSON.stringify(levels) + ';\n',
);
writeFileSync('tests/routes.json', JSON.stringify(routes));
