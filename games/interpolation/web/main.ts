import {gameStore,scopedKey} from '../../../shared/session/profile.ts';
import { briefing, deliveryPrompt, progressLine, updateClock } from '../../../shared/sprint.ts';
import { beginRace, deliver, submitScore } from '../../../shared/round.ts';
import { running, stages } from '../../../shared/cup.ts';
import { grade } from '../../../shared/score.ts';
import '../../../shared/track/track.css';
import { mount } from '../../../shared/track/view.ts';
import { readSharedSession, recordSharedAttempt, persistSharedSession } from '../../../shared/session.ts';
import './style.css';
import layout from './layout.txt?raw';
import { tournamentLevel } from './finals.ts';
import { levels } from './levels.ts';
import {
  type Point,
  type Method,
  methods,
  sorted,
  sample,
  distribute,
  interpolate,
  formula,
} from './math.ts';
import { target, score } from './model.ts';
import { Flight, physics } from './physics.ts';
import { board, coords } from './render.ts';
import { merge, better, type Store, type Team, type Race } from './session.ts';
declare const __MARBLE_ENGINE_PATH__: string;
mount({ title: 'Curve Architect', editor: layout });
document.title = 'Curve Architect';
const $ = (id: string) => document.getElementById(id) as HTMLButtonElement;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
const txt = (id: string, s: unknown) => {
  if (id === 'warning') $(id).hidden = false;
  $(id).textContent = String(s);
};
const canvas = document.querySelector<HTMLCanvasElement>('#marble-board')!;
const key = 'curve-architect-v2-app';
let store: Store = { ranking: [], archive: [] };
function warn() {
  txt('warning', 'Salvataggio locale non disponibile. Esporta i risultati prima di uscire.');
}
function save() {
  try {
    gameStore().setItem(scopedKey(key), JSON.stringify(store));
  } catch {
    warn();
  }
}
try {
  const raw = gameStore().getItem(scopedKey(key));
  if (raw) {
    const data = JSON.parse(raw);
    if (!Array.isArray(data.archive)) throw Error();
    store = { ...data, ranking: merge([], data.ranking) };
  }
} catch {
  warn();
}
function archive() {
  if (store.team) {
    delete store.team.race;
    store.archive.push(store.team);
    delete store.team;
  }
  save();
}
let engineFailed = false;
let mode = 0,
  index = 0,
  l = levels[0]!,
  method: Method = 'poly',
  nodes: Point[] = [],
  selected = -1,
  path: Point[] = [],
  ghost: Point[] = [],
  flight: Flight | undefined,
  engine: Awaited<ReturnType<typeof physics>> | undefined;
let history: { nodes: Point[]; method: Method }[] = [],
  drag: { idx: number; before: Point[]; id: number } | undefined;
const session = readSharedSession()!;
const progress = session.games['curve-architect'];
if (store.team?.id !== session.sessionId) {
  archive();
  store.team = { id: session.sessionId, name: session.teamName, best: {} };
  save();
}
const team = () => store.team as Team;
const gameId = 'curve-architect';
const cup = session.cup!;
const heat = cup.rounds[gameId];
if (heat?.end === null) {
  const list = stages(cup.code, gameId, cup.minutes),
    prior = team().race;
  const r: Race = {
    code: cup.code,
    minutes: cup.minutes,
    until: heat.start + cup.minutes * 60000,
    list,
    results: {},
  };
  heat.best.forEach((v, i) => {
    const n = list[i]!;
    if (v !== null)
      r.results[n] =
        prior?.results[n]?.points === v ? prior.results[n]! : { points: v, used: 0, complete: v === 100 };
  });
  team().race = r;
} else delete team().race;

const groups = [
  'Tutorial',
  'Primi tracciati',
  'Ponti e vincoli',
  'Semplifica',
  'Effetto Runge',
  'Nodi di Chebyshev',
  'Piste avanzate',
];
const modes = ['classic', 'explore', 'tournament'];
const dialog = document.querySelector<HTMLDialogElement>('#panel')!;
const render = board(canvas, draw);
let paused = false,
  started = 0;
function retrySave() {
  if (session.saveState === 'pending') void persistSharedSession(session);
}
window.addEventListener('online', retrySave);
window.setInterval(retrySave, 8000);
function panel(title: string, html: string) {
  txt('panel-title', title);
  $('panel-body').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$('close').onclick = () => dialog.close();
$('back-menu').onclick = () => location.assign(new URL('./', document.baseURI));
$('help').onclick = () =>
  panel(
    'Come si gioca',
    '<p>Posiziona i punti blu sul piano e trascinali. I triangoli rossi sono fissi. Ogni nodo deve avere una x diversa. Usa + per inserire un nuovo punto con le coordinate.</p><p>Raccogli le stelle e raggiungi il doppio anello. Evita le zone rosse. Con due palline, quella blu segue le stelle dorate e quella rosa segue le stelle rosa.</p><p>Spazio lancia, R riparte, Canc o clic destro elimina un nodo, ⌘/Ctrl Z annulla. Alt + Maiusc + R ripristina la postazione.</p><p>60 punti per le stelle in proporzione, 15 per gli arrivi, fino a 25 per l’efficienza a percorso completo. Ogni nodo libero oltre il riferimento aumenta il divisore del bonus di 0,25.</p><p>Solo il torneo a tempo assegna punti alla squadra. Tutorial ed Esplora servono per allenarsi.</p>',
  );
$('hint').onclick = () => {
  $('tip').hidden = !$('tip').hidden;
};
function selectLevel() {
  panel(
    'Scegli una sfida',
    '<p>30 piste in sei gruppi. Puoi provare qualsiasi livello e migliorare il tuo record.</p>',
  );
  for (let c = 1; c <= 6; c++) {
    const h = document.createElement('h3'),
      grid = document.createElement('div');
    h.textContent = c + ' · ' + groups[c];
    grid.className = 'tiles';
    levels.forEach((v, i) => {
      if (v.chapter !== c) return;
      const b = document.createElement('button'),
        res = team().best[i];
      b.dataset.level = String(i - 3);
      b.classList.toggle('done', !!res);
      b.classList.toggle('current', mode === 1 && index === i);
      b.innerHTML =
        i - 2 + '<small>' + v.title + '</small><small>' + (res ? res.points + '/100' : '—') + '</small>';
      b.onclick = () => navigate(1, i);
      grid.append(b);
    });
    $('panel-body').append(h, grid);
  }
}
function leaderboard(title = 'Classifica tornei') {
  panel(
    title,
    '<div class="rank" id="rank"></div><div class="row"><button id="save">Esporta JSON</button><button id="load">Importa</button></div>',
  );
  txt(
    'rank',
    [...store.ranking]
      .sort(
        (a, b) =>
          a.code.localeCompare(b.code) || a.minutes - b.minutes || b.points - a.points || a.used - b.used,
      )
      .map(
        (a) =>
          a.code + ' · ' + a.minutes + ' min · ' + a.name + ' · ' + a.points + '/500 · ' + a.used + ' nodi',
      )
      .join('\n') || 'Nessuna gara conclusa.',
  );
  $('save').onclick = download;
  $('load').onclick = () => input('file').click();
}
function tournament() {
  const r = team().race;
  if (r) {
    panel(
      'Torneo in corso',
      '<p id="raceTitle"></p><div id="stages" class="tiles"></div><button id="finish">Concludi gara</button>',
    );
    txt('raceTitle', r.code + ' · ' + remaining(r));
    r.list.forEach((n, j) => {
      const b = document.createElement('button');
      b.innerHTML =
        j + 1 + '<small>' + levels[n]!.title + '</small><small>' + (r.results[n]?.points ?? '—') + '</small>';
      b.onclick = () => navigate(2, n);
      $('stages').append(b);
    });
    $('finish').onclick = () => {
      if (confirm(deliveryPrompt(cup.rounds[gameId]!.best)))
        finish(r);
    };
    return;
  }
  if (cup.rounds[gameId] || running(cup)) return;
  panel(
    'Torneo a tempo',
    '<p>' + briefing(cup.minutes) + ' Il tempo continua anche uscendo dal gioco.</p><p>Una stella in più per ogni pallina. Raggiungi il portale con pochi nodi.</p><form id="race-form"><p id="event"></p><button id="start-race" class="primary">Avvia il cronometro →</button></form><button id="rankings">Classifica e risultati</button>',
  );
  txt('event', session.teamName + ' · ' + cup.code + ' · ' + cup.minutes + ' minuti totali');
  $('rankings').onclick = () => leaderboard('Classifica');
  if (!engine) {
    $('start-race').disabled = true;
    txt('start-race', engineFailed ? 'Motore non disponibile. Ricarica la pagina.' : 'Preparazione del motore…');
  }
  $('race-form').onsubmit = (e) => {
    e.preventDefault();
    if (!engine) return;
    const opening = beginRace(session, gameId);
    if (!opening) return;
    const r = {
      code: cup.code,
      minutes: cup.minutes,
      until: opening.start + cup.minutes * 60000,
      results: {},
      list: stages(cup.code, gameId, cup.minutes),
    };
    team().race = r;
    save();
    navigate(2, r.list[0]!);
  };
}
$('explore').onclick = selectLevel;
$('classic').onclick = () => {
  if (progress.status === 'completed') {
    panel(
      'Tutorial concluso',
      '<p>Risultato definitivo · ' +
        grade(progress.total) +
        '</p><button id="more" class="primary">Esplora le sfide →</button>',
    );
    $('more').onclick = selectLevel;
  } else navigate(0, 0);
};
$('tournament').onclick = tournament;
$('results').onclick = () => {
  if (mode === 2) {
    tournament();
    return;
  }
  panel(
    'Risultati di esplorazione',
    '<div class="rank" id="records"></div><button id="save">Esporta i record · JSON</button>',
  );
  txt(
    'records',
    levels
      .slice(3)
      .map((v, n) => {
        const a = team().best[n + 3];
        return n + 1 + ' · ' + v.title + '   ' + (a ? a.points + '/100 · ' + a.used + ' nodi' : '—');
      })
      .join('\n'),
  );
  $('save').onclick = download;
};
function sequence() {
  return mode === 0 ? [0, 1, 2] : mode === 1 ? levels.slice(3).map((_, i) => i + 3) : team().race!.list;
}
const projects = new Map<number, {nodes: Point[]; method: Method}>();
function navigate(m: number, i: number) {
  if (mode === 2 && flight?.running && !confirm('Interrompere il tentativo in corso? Il progetto rimane disponibile.')) return;
  if (mode === 2) projects.set(index, structuredClone({nodes, method}));
  dialog.close();
  stop();
  mode = m;
  openLevel(i);
}
function move(step: number) {
  const list = sequence(),
    next = list[list.indexOf(index) + step];
  if (next !== undefined) navigate(mode, next);
  else if (mode === 2) tournament();
  else selectLevel();
}
$('prev-level').onclick = () => move(-1);
$('next-level').onclick = () => move(1);
$('continue').onclick = () =>
  mode === 0 && progress.status === 'completed' ? $('back-menu').click() : move(1);
$('retry').onclick = () => {
  if (mode === 0 && progress.status === 'completed') selectLevel();
  else $('restart').click();
};
$('pause').onclick = () => {
  paused = !paused;
  txt('pause', paused ? 'Riprendi' : 'Pausa');
};
function labels() {
  const list = sequence(),
    pos = list.indexOf(index);
  modes.forEach((name, n) => {
    $(name).classList.toggle('active', n === mode);
    $(name).disabled = (mode === 2 && n !== 2) || (n === 2 && !!cup.rounds[gameId]?.end);
  });
  txt('team-label', 'Squadra · ' + session.teamName);
  txt('group', mode === 2 ? 'Torneo · ' + team().race!.code : groups[l.chapter]);
  txt('level-label', pos + 1 + ' / ' + list.length);
  txt('level-title', l.title);
  txt(
    'level-subtitle',
    mode === 0
      ? l.hint
      : l.target
        ? 'Distribuisci i nodi sulla traccia verde e controlla le oscillazioni.'
        : l.chapter === 3
          ? 'Elimina i nodi superflui conservando tutte le stelle.'
          : l.lanes.length > 1
            ? 'Una sola pista per due palline. Segui i rispettivi colori.'
            : 'Raccogli tutte le stelle e raggiungi il portale con pochi nodi.',
  );
  txt('tip', l.hint);
  $('tip').hidden = true;
  $('hint').disabled = mode === 2;
  txt('legend', '● Nodo libero  ·  ▲ Vincolo  ·  × Pericolo  ·  ◎ Arrivo');
  $('prev-level').disabled = pos === 0;
  $('next-level').disabled = pos === list.length - 1;
  $('results').hidden = mode === 0;
  txt('results', mode === 1 ? 'Risultati di esplorazione' : 'Classifica · Concludi gara');
  if (mode === 2) {
    updateClock($('timer'), Math.max(0, Math.ceil((team().race!.until - Date.now()) / 1000)), cup.minutes);
  } else txt('timer', '');
}
function meter() {
  const got = flight?.balls.flatMap((b) => b.seen).filter(Boolean).length ?? 0,
    n = l.lanes.flatMap((a) => a.stars).length;
  const points = score(got, n, !!flight?.balls.every((b) => b.goal), nodes.length, l.par).total;
  txt(
    'score-line',
    '★ ' + got + ' / ' + n + '  ·  ' + (mode === 0 ? Math.round(points) : points) + ' / 100 punti',
  );
  txt(
    'progress',
    mode === 0
      ? 'Tutorial · ' + progress.levelScores.filter(v => v !== null).length + '/3 completate'
      : mode === 1
        ? 'Esplora · Record ' + (team().best[index]?.points ?? '—') + '/100'
        : progressLine(cup.rounds[gameId]!.best, sequence().indexOf(index)),
  );
}
function recordTutorial(f: Flight, abandoned = false) {
  if (mode !== 0 || progress.status === 'completed') return;
  const got = f.balls.flatMap((b) => b.seen).filter(Boolean).length,
    total = l.lanes.flatMap((a) => a.stars).length,
    goal = f.balls.every((b) => b.goal);
  if (
    recordSharedAttempt(session, 'curve-architect', index, {
      attemptId: crypto.randomUUID(),
      levelId: 'curve-0' + (index + 1),
      levelVersion: '1.0.0',
      maximum: 100,
      state: abandoned ? 'abandoned' : 'concluded',
      score: abandoned ? 0 : Math.round(score(got, total, goal, nodes.length, l.par).total),
      startedAt: new Date(started).toISOString(),
      concludedAt: new Date().toISOString(),
      details: {
        collectedStars: got,
        maximumStars: total,
        goal,
        used: nodes.length,
        method,
        simulatedSeconds: f.ticks / 240,
      },
    })
  )
    void persistSharedSession(session);
}
function stop() {
  if (mode === 0 && flight?.running) recordTutorial(flight, true);
  flight?.dispose();
  paused = false;
  txt('pause', 'Pausa');
  $('pause').disabled = true;
  $('marble-math').hidden = true;
  flight = undefined;
  drag = undefined;
  ghost = [];
  $('launch').disabled = false;
}
function remaining(r: Race) {
  const n = Math.max(0, Math.ceil((r.until - Date.now()) / 1000));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
function finish(r: Race) {
  if (team().race !== r) return;
  stop();
  const results = Object.values(r.results),
    points = Number(results.reduce((s, v) => s + v.points, 0).toFixed(2));
  store.ranking.push({
    id: crypto.randomUUID(),
    name: team().name,
    code: r.code,
    minutes: r.minutes,
    points,
    used: results.reduce((s, v) => s + v.used, 0),
  });
  delete team().race;
  save();
  deliver(session, gameId);
  location.replace(new URL('./', document.baseURI));
}
setInterval(() => {
  const r = store.team?.race;
  if (!r) return;
  if (Date.now() >= r.until) {
    finish(r);
    return;
  }
  if (mode === 2) {
    updateClock($('timer'), Math.max(0, Math.ceil((r.until - Date.now()) / 1000)), cup.minutes);
    if ($('raceTitle')) txt('raceTitle', r.code + ' · ' + remaining(r));
  }
}, 250);
function download() {
  const link = document.createElement('a');
  link.download = 'Curve-Architect-' + Date.now() + '.json';
  link.href = URL.createObjectURL(new Blob([JSON.stringify({...store, stagesPerRace: 5}, null, 2)], { type: 'application/json' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
$('file').onchange = async () => {
  try {
    const file = input('file').files?.[0];
    if (!file) return;
    const imported = JSON.parse(await file.text());
    if (imported.stagesPerRace !== 5) throw Error('Formato incompatibile');
    store.ranking = merge(store.ranking, imported.ranking);
    save();
    leaderboard();
    txt('warning', 'Classifiche unite.');
  } catch {
    txt('warning', 'File di classifica non valido.');
  } finally {
    input('file').value = '';
  }
};
function openLevel(i: number) {
  stop();
  index = i;
  l = mode === 2 ? tournamentLevel(levels[i]!) : levels[i]!;
  const saved = mode === 2 ? projects.get(i) : undefined;
  method = saved?.method ?? l.methods[0]!;
  nodes = saved?.nodes ?? l.initial.slice();
  history = [];
  labels();
  selected = -1;
  $('method').innerHTML = l.methods
    .map((m) => '<option value="' + m + '">' + methods[m] + '</option>')
    .join('');
  $('method').disabled = l.methods.length === 1;
  $('distribution').hidden = !l.target;
  $('cheb').hidden = l.chapter === 4;
  input('y').disabled = !!l.target;
  txt(
    'runge',
    l.target
      ? 'La traccia verde è una funzione di Runge inclinata. Un polinomio con molti nodi equidistanti può oscillare ai bordi. I nodi di Chebyshev–Lobatto sono più fitti alle estremità. Lo scarto è stimato su 501 campioni.'
      : '',
  );
  refresh();
  window.scrollTo(0, 0);
}
function draw() {
  meter();
  render(l, path, ghost, nodes, selected, flight);
}
function refresh() {
  const all = l.fixed.concat(nodes),
    n = all.length,
    p = nodes[selected];
  $('method').value = method;
  txt('used', nodes.length);
  txt('par', l.par);
  $('degree').innerHTML = (method === 'poly' ? 'Grado ≤' : 'Tratti') + '<b>' + Math.max(0, n - 1) + '</b>';
  const potential = score(1, 1, true, nodes.length, l.par).total;
  txt('potential', mode === 0 ? Math.round(potential) : potential);
  input('count').value = String(n);
  $('undo').disabled = !history.length;
  $('del').disabled = !p;
  txt('put', p ? 'Sposta' : 'Aggiungi');
  input('x').value = p ? String(p[0]) : '';
  input('y').value = p ? String(p[1]) : '';
  path = [];
  txt('marble-status', '');
  txt('error', '');
  txt('formula', '');
  try {
    path = sample(all, method);
    txt('formula', formula(all, method));
    if (l.target) {
      const f = interpolate(all, method);
      let err = 0;
      for (let i = 0; i <= 500; i++) err = Math.max(err, Math.abs(f(i / 50) - target(l, i / 50)));
      txt('error', 'Scarto massimo ≈ ' + err.toFixed(3));
    }
  } catch (e) {
    path = [];
    txt('marble-status', (e as Error).message);
  }
  txt(
    'points',
    sorted(all)
      .map(([x, y]) => '(' + Number(x.toFixed(3)) + ', ' + Number(y.toFixed(3)) + ')')
      .join(' · '),
  );
  $('launch').disabled = !path.length || !engine || (mode === 0 && progress.status === 'completed');
  draw();
}
function remember(before = nodes) {
  history.push({ nodes: before, method });
  if (history.length > 150) history.shift();
}
function change(p: Point[], m = method) {
  stop();
  remember();
  nodes = p;
  method = m;
  selected = -1;
  refresh();
}
function put(p: Point, i: number) {
  const [x, y] = p;
  if (!Number.isFinite(x + y) || x < 0 || x > 10 || y < 0 || y > 10) return false;
  if (l.fixed.concat(nodes.filter((_, k) => k !== i)).some((v) => Math.abs(v[0] - x) < 1e-8)) {
    txt('marble-status', 'Scegli una x diversa.');
    return false;
  }
  const q = nodes.slice();
  selected = i < 0 ? q.length : i;
  q[selected] = [x, l.target ? target(l, x) : y];
  nodes = q;
  return true;
}
function remove(i = selected) {
  if (i >= 0) change(nodes.filter((_, j) => i !== j));
}
$('undo').onclick = () => {
  const h = history.pop();
  if (h) {
    stop();
    nodes = h.nodes;
    method = h.method;
    selected = -1;
    refresh();
  }
};
$('clear').onclick = () => change(l.initial.slice(), l.methods[0]!);
$('method').onchange = () => change(nodes, $('method').value as Method);
$('del').onclick = () => remove();
$('plus').onclick = () => {
  stop();
  selected = -1;
  refresh();
};
$('node-form').onsubmit = (e) => {
  e.preventDefault();
  const before = nodes;
  stop();
  if (put([Number(input('x').value), Number(input('y').value)], selected)) {
    remember(before);
    refresh();
  }
};
for (const id of ['even', 'cheb'])
  $(id).onclick = () => {
    const count = Number(input('count').value);
    if (!Number.isInteger(count) || count < 2 || count > 6001) {
      txt('marble-status', 'Usa un numero intero da 2 a 6001 entro la risoluzione della pista.');
      return;
    }
    change(distribute(count, id === 'cheb', (x) => target(l, x)).slice(1, -1));
  };
function hit([x, y]: Point) {
  const radius = 155 / canvas.clientWidth;
  return nodes.findIndex(([a, b]) => Math.hypot(a - x, b - y) < radius);
}
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  remove(hit(coords(canvas, e)));
};
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || drag || flight?.running) return;
  e.preventDefault();
  stop();
  const p = coords(canvas, e),
    idx = hit(p),
    before = nodes;
  if (idx < 0 && !put(p, -1)) return;
  selected = idx < 0 ? nodes.length - 1 : idx;
  drag = { idx: selected, before, id: e.pointerId };
  ghost = path;
  canvas.setPointerCapture(e.pointerId);
  refresh();
};
canvas.addEventListener('pointermove', (e) => {
  if (drag?.id === e.pointerId && put(coords(canvas, e), drag.idx)) refresh();
});
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) {
    if (drag.before !== nodes) remember(drag.before);
    drag = undefined;
    ghost = [];
    refresh();
  }
};
$('restart').onclick = () => {
  stop();
  refresh();
};
function complete(f: Flight) {
  const got = f.balls.reduce((n, b) => n + b.seen.filter(Boolean).length, 0),
    total = f.balls.reduce((n, b) => n + b.seen.length, 0),
    goal = f.balls.every((b) => b.goal);
  const result = score(got, total, goal, nodes.length, l.par),
    record = { points: result.total, used: nodes.length, complete: goal && got === total };
  const r = team().race;
  if (mode === 2 && (!r || Date.now() >= r.until)) {
    if (r) finish(r);
    return;
  }

  if (mode === 0) recordTutorial(f);
  else {
    const best = mode === 2 ? r!.results : team().best;
    if (better(record, best[index])) best[index] = record;
    if (mode === 2) submitScore(session, gameId, r!.list.indexOf(index), best[index]!.points);
    save();
  }
  meter();
  $('pause').disabled = true;
  $('marble-math').hidden = false;
  txt('math-title', record.complete ? 'Pista completata' : f.balls.map((b) => b.stop).join(' · '));
  txt(
    'math-text',
    record.complete
      ? nodes.length > l.par
        ? 'Prova a togliere un nodo.'
        : nodes.length < l.par
          ? 'Hai battuto il riferimento!'
          : 'Obiettivo raggiunto!'
      : 'Osserva la scia e correggi la pista.',
  );
  txt(
    'math-detail',
    l.target
      ? $('runge').textContent
      : method === 'poly'
        ? 'Con n nodi il polinomio ha grado al massimo n − 1. Spostare un nodo può modificare anche i tratti lontani.'
        : method === 'line'
          ? 'Ogni tratto unisce due punti vicini. Spostando un nodo cambi solo i segmenti che lo toccano.'
          : 'La spline raccorda polinomi cubici con la stessa pendenza e la stessa derivata seconda nei nodi interni.',
  );
  if (mode === 2) {
    txt('math-text', 'Stelle ' + got + '/' + total + ' · Arrivo ' + result.goal + '/15 · Efficienza ' + Number(result.efficiency.toFixed(2)) + '/25');
    txt('math-detail', !goal ? 'Controlla la scia vicino al portale. Ogni pallina deve arrivare.' :
      got < total ? 'Arrivo raggiunto. Correggi la pista vicino alle stelle mancanti.' :
      nodes.length > l.par ? 'Prova a eliminare ' + (nodes.length - l.par) + ' nodi senza perdere stelle.' : 'Pista completa con il massimo punteggio.');
  }
  const done = mode === 0 && progress.status === 'completed';
  $('marble-game-finale').hidden = !done;
  $('retry').hidden = done;
  txt('marble-game-summary', session.teamName + ' · ' + grade(progress.total) + '. Il tutorial è concluso.');
  txt(
    'continue',
    done
      ? session.state === 'completed'
        ? 'Vedi risultato →'
        : 'Torna ai giochi →'
      : index === sequence().at(-1)
        ? mode === 2
          ? 'Riepilogo gara →'
          : mode === 0
            ? 'Esplora →'
            : 'Livelli →'
        : 'Continua →',
  );
  $('launch').disabled = done;
  txt(
    'marble-status',
    f.balls.map((b) => b.stop).join(' · ') +
      ' · ★ ' +
      got +
      '/' +
      total +
      ' · ' +
      (mode === 0 ? Math.round(result.total) : result.total) +
      ' / 100 pt',
  );
}
$('launch').onclick = () => {
  if (!engine || flight?.running || !path.length) return;
  stop();
  selected = -1;
  refresh();
  try {
    const f = new Flight(engine, l, path);
    flight = f;
    $('launch').disabled = true;
    txt('marble-status', 'Lancio in corso…');
    started = Date.now();
    $('pause').disabled = mode === 2;
    let last = performance.now(),
      elapsed = 0;
    function frame(now: number) {
      if (flight !== f) return;
      try {
        if (!paused) elapsed += Math.min(120, now - last);
        last = now;
        const until = elapsed * 0.24;
        while (f.running && f.ticks < until) f.step();
        draw();
        if (f.running) requestAnimationFrame(frame);
        else {
          f.dispose();
          complete(f);
        }
      } catch (e) {
        stop();
        txt('marble-status', (e as Error).message);
      }
    }
    requestAnimationFrame(frame);
  } catch (e) {
    txt('marble-status', (e as Error).message);
  }
};
document.addEventListener('keydown', (e) => {
  if (e.altKey && e.shiftKey && e.code === 'KeyR') {
    return;
  }
  if (
    dialog.open ||
    document.querySelector('dialog[open]') ||
    e.repeat ||
    (e.target as HTMLElement)?.matches('input,select,textarea')
  )
    return;
  const id =
    e.code === 'Space'
      ? 'launch'
      : e.code === 'KeyR' && !e.metaKey && !e.ctrlKey
        ? 'restart'
        : e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)
          ? 'undo'
          : ['Delete', 'Backspace'].includes(e.code)
            ? 'del'
            : '';
  if (id) {
    e.preventDefault();
    $(id).click();
  }
});

const requested = new URLSearchParams(location.search).get('mode');
if (team().race) {
  const next = cup.rounds[gameId]!.best.findIndex(v => v === null);
  navigate(2, team().race!.list[Math.max(0, next)]!);
}
else {
  const explore = requested === 'explore' || progress.status === 'completed';
  const pending = progress.levelScores.findIndex((v) => v === null);
  navigate(explore ? 1 : 0, explore ? 3 : Math.max(0, pending));
  if (requested === 'tournament') tournament();
  else if (explore) selectLevel();
}
const dir = typeof __MARBLE_ENGINE_PATH__ === 'string' ? __MARBLE_ENGINE_PATH__ : 'wasm';
physics(new URL(dir + '/marble.js', document.baseURI).href)
  .then((m) => {
    engine = m;
    if ($('start-race')) {
      $('start-race').disabled = false;
      txt('start-race', 'Avvia il cronometro →');
    }
    refresh();
  })
  .catch(() => {
    engineFailed = true;
    const message = 'Motore non disponibile. Ricarica la pagina o verifica la compilazione WebAssembly.';
    txt('warning', message);
    if ($('start-race')) {
      $('start-race').disabled = true;
      txt('start-race', message);
    }
  });
