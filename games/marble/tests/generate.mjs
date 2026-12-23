// Offline authoring tool. Derive targets from real fixed-step paths, then verify the finished board separately.
import { Flight, position } from '../web/mission.ts';
import { compileFormula, sampleCurve, joinNearbyCurveEndpoints } from '../web/functions.ts';
import { writeFileSync } from 'node:fs';
const url = new URL('../../../apps/web/public/wasm/marble.js', import.meta.url).href;
const names = [
  'In discesa',
  'Controcorrente',
  'Filo teso',
  'Risalita',
  'Passaggio stretto',
  'Due piste',
  'Cambio di passo',
  'Il gomito',
  'Gradino',
  'Ultima svolta',
  'La conca',
  'Vertice a destra',
  'Mezzaluna',
  'Il trampolino',
  'Oltre la valle',
  'Prima cresta',
  'Marea',
  'Alta frequenza',
  'La risacca',
  'Fase inversa',
  'Varco viola',
  'Rimbalzo verde',
  'Salto di quota',
  'Impulso verticale',
  'Salto nel vuoto',
  'Due fronti',
  'Pendenze opposte',
  'Specchio rotto',
  'Incrocio',
  'Gran finale',
];
const tips = [
  [
    'Inclina la retta verso la prima stella.',
    'Se x cresce di 1, di quanto cambia y? Prova a cambiare solo m.',
    'Due punti determinano la pendenza m = (y₂ − y₁)/(x₂ − x₁). La pallina può staccarsi dalla rampa.',
  ],
  [
    'Cambia inclinazione nel punto di raccordo.',
    'Dove deve finire il primo tratto? Usa quel valore come inizio del secondo.',
    'Per un raccordo continuo in x = c imponi m₁c + q₁ = m₂c + q₂. Pendenze diverse cambiano la direzione.',
  ],
  [
    'Sposta il fondo della parabola.',
    'Il punto più basso ha coordinate (h, k) quando a è positivo.',
    'In y = a(x − h)² + k il parametro a regola l’apertura. A parità di distanza dal vertice le due altezze coincidono.',
  ],
  [
    'Regola creste e avvallamenti.',
    'Sposta l’onda con p. Le distanze tra le creste dipendono da w.',
    'Per w diverso da zero, il periodo è 2π/|w|. L’altezza fra minimo e massimo vale 2|A|.',
  ],
  [
    'Guida il volo dopo il passaggio speciale.',
    'La velocità orizzontale si conserva durante il trasferimento.',
    'Nel volo libero, dopo un tempo t la quota è y₀ + vᵧt − 4,905t². Una velocità verticale positiva fa salire la pallina.',
  ],
  [
    'Usa due intervalli e separa le piste.',
    'Ogni pallina raccoglie solo i propri bersagli. Il diamante è della seconda.',
    'Le curve sono comuni alle due palline. Restringi gli intervalli per cambiare una pista senza interferire con l’altra.',
  ],
];
const lines = [
  [-0.4, 7.8],
  [0.6, 2],
  [-0.7, 8.5],
  [0.4, 3.8],
  [-0.55, 7.2],
];
const bends = [
  [-0.7, -0.15, 8.6],
  [-0.35, -0.95, 8.3],
  [-0.85, 0.1, 8.9],
  [-0.6, -1, 8.9],
  [-0.9, 0.25, 9.1],
];
const valleys = [
  [0.13, 5, 4],
  [0.18, 5.5, 3],
  [0.15, 4.5, 4.6],
  [0.21, 5, 3.5],
  [0.12, 6, 3],
];
const waves = [
  [1, 1, 0.5, 5],
  [1.4, 0.9, 1.5, 5],
  [1.4, 1.1, 1.5, 6],
  [1.4, 1.3, 1, 6],
  [1.1, 1.7, 2, 4],
];
const tracks = [],
  answers = [];
const round = (x) => Math.round(x * 100) / 100;
for (let n = 0; n < 30; n++) {
  const g = Math.floor(n / 5),
    j = n % 5,
    reverse = g === 0 && j % 2;
  const [subtitle, curiosity, detail] = tips[g];
  const m = {
    id: 'orbit-' + String(n + 1).padStart(2, '0'),
    version: '2.0.0',
    title: names[n],
    group: g,
    subtitle,
    curiosity,
    detail,
    start: [reverse ? 8.8 : 1.2, 9.35],
    stars: [[99, 99]],
    hazards: [],
    zones: [],
    par: g === 1 || g === 5 ? 2 : 1,
    ordered: n >= 4,
  };
  m.maxCurves = m.par + (n > 2 ? 1 : 0);
  let parts = [];
  const line = (s, q, l = 0, r = 10) => [s + '*x+' + round(q), l, r];
  if (g === 0) parts = [line(...lines[j])];
  if (g === 1) {
    const [s, t, q] = bends[j];
    parts = [line(s, q, 0, 5), line(t, q + 5 * (s - t), 5, 10)];
  }
  if (g === 2) {
    const [a, h, k] = valleys[j];
    parts = [[a + '*(x-' + h + ')^2+' + k, 0, 10]];
  }
  if (g === 3) {
    const [a, w, p, k] = waves[j];
    parts = [[a + '*sin(' + w + '*x+' + p + ')+' + k, 0, 10]];
  }
  if (g === 4) {
    parts = [line(-0.45 - 0.05 * j, 7.8 + 0.2 * j)];
  }
  if (g === 5) {
    m.second = [8.8, 9.2];
    m.split = 3;
    parts = [line(-0.5 - 0.1 * j, 8.2, 0, 4.9), line(0.8 - 0.1 * j, 1.1 + 0.65 * j, 5.1, 10)];
  }
  const curves = joinNearbyCurveEndpoints(
    parts.map(([f, l, r], k) => sampleCurve(String(k), compileFormula(f), l, r)),
  );
  async function trace() {
    const flight = await Flight.create(m, curves, url),
      paths = flight.states.map(() => []);
    for (let t = 0; t < 2400 && flight.running; t++) {
      flight.step();
      flight.states.forEach((s, i) => {
        if (s.running) paths[i].push(position(s));
      });
    }
    flight.dispose();
    return paths;
  }
  let paths = await trace();
  const get = (i, x) => paths[i].find(([u]) => (reverse || i ? u <= x : u >= x))?.map(round);
  if (g === 4) {
    const trigger = get(0, 3.2 + j * 0.25);
    if (j % 2) m.spring = trigger;
    else m.portal = [trigger, [5.7, 8.5 - j * 0.35]];
    paths = await trace();
  }
  let xs = g === 5 ? [2, 3.15, 4.35] : g === 4 ? [2.35, 6.2, 7.45, 8.8] : [2.6, 4.35, 6.25, 8.3];
  if (reverse) xs = xs.map((x) => 10 - x);
  m.stars = xs.map((x) => get(0, x));
  if (g === 5) m.stars.push(...[8.1, 7, 5.8].map((x) => get(1, x)));
  if (m.stars.some((p) => !p || p[1] < 0.5 || p[1] > 9.6)) {
    console.log(n, names[n], m.stars, 'range', Math.max(...paths[0].map((p) => p[0])));
    continue;
  }
  if (n >= 2) {
    const [x, y] = m.stars[1];
    const dir = y > 5 ? -1 : 1;
    const travel = n >= 8 ? 0.52 : 0;
    const gap = n === 20 ? 2.1 : n >= 8 ? 1.18 : 0.91;
    m.zones.push({ center: [x, round(y + dir * gap)], r: 0.31, travel });
    if (n >= 6) {
      const [u, v] = m.stars.at(-2);
      m.zones.push({
        center: [u, round(v + (v > 8 ? -1 : v < 2 ? 1 : -dir) * (n === 20 ? 1.6 : 0.97))],
        r: 0.32,
        travel: 0,
      });
    }
  }
  if (g === 4 && !m.spring) m.zones.push({ center: [4.95, 4.8], r: 0.86, travel: 0.6 });
  tracks.push(m);
  answers.push(parts);
}
if (tracks.length === 30) {
  writeFileSync(
    new URL('../web/atlas.ts', import.meta.url),
    "import type {Mission} from './mission.ts';\nexport const atlas:Mission[]=[\n" +
      tracks.map((t) => JSON.stringify(t)).join(',\n') +
      '\n];\n',
  );
  writeFileSync(new URL('routes.json', import.meta.url), JSON.stringify(answers, null, 2) + '\n');
}
