import { briefing, deliveryPrompt, progressLine, updateClock, isSprint } from '../../../../shared/sprint.ts';
import { beginRace, deliver, submitScore } from '../../../../shared/round.ts';
import { running, stages } from '../../../../shared/cup.ts';
import { grade } from '../../../../shared/score.ts';
import { lesson } from './lesson.ts';
import '../../../../shared/track/track.css';
import './style.css';
import { mount } from '../../../../shared/track/view.ts';
import { readSharedSession, recordSharedAttempt, persistSharedSession } from '../../../../shared/session.ts';
import { merge, better, type Store, type Team, type Race } from '../../../../shared/track/contest.ts';
import { Engine } from '../../bindings/typescript/engine.ts';
import { levels } from './levels.ts';
import {
  groups,
  rate,
  fresh,
  empty,
  stroke,
  cost,
  points,
  Flow,
  labels as names,
  type Plan,
  type Point,
} from './model.ts';
import { artist, locate } from './paint.ts';
import layout from './editor.txt?raw';
declare const __RUSCELLO_ENGINE_PATH__: string;
mount({ title: 'Hydro Challenge', editor: layout });
document.title = 'Hydro Challenge';
const $ = (id: string) => document.getElementById(id) as HTMLButtonElement;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
const txt = (id: string, s: unknown) => {
  if (id === 'warning') $(id).hidden = false;
  $(id).textContent = String(s);
};
const canvas = document.querySelector<HTMLCanvasElement>('#marble-board')!;
const key = 'hydro:arena:v2';
let store: Store = { ranking: [], archive: [] };
function warn() {
  txt('warning', 'Salvataggio locale non disponibile. Esporta i risultati prima di uscire.');
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    warn();
  }
}
try {
  const raw = localStorage.getItem(key);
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
  plan = fresh(l),
  flow: Flow | undefined,
  engine: Engine | undefined;
let history: Plan[] = [],
  used = 0,
  previous: Float32Array | undefined;
let drag: { id: number; start: Point; last: Point; before: Plan } | undefined, cursor: Point | undefined;
const art = artist(canvas);
const session = readSharedSession()!;
const progress = session.games.ruscello;
if (store.team?.id !== session.sessionId) {
  archive();
  store.team = { id: session.sessionId, name: session.teamName, best: {} };
  save();
}
const team = () => store.team as Team;
const gameId = 'ruscello';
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

const modes = ['classic', 'explore', 'tournament'];
const dialog = document.querySelector<HTMLDialogElement>('#panel')!;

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
    '<p>Scava nella terra marrone con la pala. Unisci la diga gialla ai bacini e attraversa le stelle. La roccia grigia è fissa. Per raccogliere una stella servono almeno 2 L nella sua area nello stesso istante.</p><p>Trascina per tracciare una barriera o usa il divisore a V nelle sfide avanzate. Regola il varco e il ritardo. Dopo l’apertura il progetto è bloccato. Riparti mantiene lo scavo.</p><p>50 punti per la distribuzione, 20 per le stelle, fino a 10 per la sicurezza e 20 per il costo. Nelle gare da 5, 8 e 10 minuti i due bonus crescono con la precisione dei volumi. Per il bonus costo servono tutte le stelle. Un allagamento annulla entrambi i bonus. Ogni cella scavata e ogni cella costruita costano 1. Le zone rosse devono restare asciutte.</p><p>Spazio apre la diga, R riparte, Cmd/Ctrl Z annulla. Usa le frecce sul campo e Invio per usare la pala. Alt + Maiusc + R ripristina la postazione.</p><p>Solo il torneo a tempo assegna punti alla squadra. Tutorial ed Esplora servono per allenarsi.</p>',
  );
$('hint').onclick = () => {
  $('tip').hidden = !$('tip').hidden;
};
function selectLevel() {
  panel(
    'Scegli una sfida',
    '<p>30 mappe in sei gruppi. Puoi provare qualsiasi livello e migliorare il tuo record.</p>',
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
          a.code + ' · ' + a.minutes + ' min · ' + a.name + ' · ' + a.points + '/300 · ' + a.used + ' unità',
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
    '<p>' + briefing(cup.minutes) + ' Il tempo continua anche uscendo dal gioco.</p><form id="race-form"><p id="event"></p><button id="start-race" class="primary">Avvia il cronometro →</button></form><button id="rankings">Classifica e risultati</button>',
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
  if (progress.status === 'in-progress' && progress.scoringVersion === 'peak-retention-v1') {
    location.assign('?game=ruscello&mode=classic');
    return;
  }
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
        return n + 1 + ' · ' + v.title + '   ' + (a ? a.points + '/100 · ' + a.used + ' unità' : '—');
      })
      .join('\n'),
  );
  $('save').onclick = download;
};
function sequence() {
  return mode === 0 ? [0, 1, 2] : mode === 1 ? levels.slice(3).map((_, i) => i + 3) : team().race!.list;
}
const projects = new Map<number, Plan>();
function navigate(m: number, i: number) {
  if (mode === 2 && flow && !flow.done && !confirm('Interrompere il tentativo in corso? Il progetto rimane disponibile.')) return;
  if (mode === 2) projects.set(index, structuredClone(plan));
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
      ? [
          'Scava in verticale dalla diga gialla alle tre stelle, poi apri la diga.',
          'Aggira la roccia a destra e collega le stelle con un solo scavo.',
          'Scava due canali uguali sotto la diga, uno per ciascun bacino.',
        ][index]
      : l.targets.length === 1
        ? 'Porta acqua al bacino e raccogli le stelle con il minimo scavo.'
        : 'Ripartisci i 100 L tra i bacini rispettando le quantità richieste.',
  );
  txt('tip', l.hint || hints[l.chapter]);
  $('tip').hidden = true;
  $('hint').disabled = mode === 2;
  txt('legend', '★ Stella · × Zona protetta · ↓ Perdita');
  $('prev-level').disabled = pos === 0;
  $('next-level').disabled = pos === list.length - 1;
  $('results').hidden = mode === 0;
  txt('results', mode === 1 ? 'Risultati di esplorazione' : 'Classifica · Concludi gara');
  if (mode === 2) {
    updateClock($('timer'), Math.max(0, Math.ceil((team().race!.until - Date.now()) / 1000)), cup.minutes);
  } else txt('timer', '');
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
  link.download = 'Hydro-Challenge-' + Date.now() + '.json';
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ ...store, game: 'hydro-v2' }, null, 2)], { type: 'application/json' }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
$('file').onchange = async () => {
  try {
    const file = input('file').files?.[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    if (data.game !== 'hydro-v2') throw Error('Classifica incompatibile');
    store.ranking = merge(store.ranking, data.ranking);
    save();
    leaderboard();
    txt('warning', 'Classifiche unite.');
  } catch {
    txt('warning', 'File di classifica non valido.');
  } finally {
    input('file').value = '';
  }
};
const hints = [
  'Usa la pala da cinque celle. Inizia lo scavo subito sotto la diga e arriva fino al bordo inferiore della terra.',
  'Collega le stelle con tratti in discesa. Nelle curve strette l’acqua può rimanere intrappolata.',
  'Le fasce rosa scaricano acqua fuori dai bacini. Lascia una parete di terra fra lo scavo e le croci rosse.',
  'Per mandare più acqua a un bacino prova ad allargare il ramo che lo alimenta. Controlla il bilancio dopo la prova.',
  'Trascina per costruire un argine inclinato nella cavità azzurra. Un divisore a V separa il getto in due rami.',
  'Confronta due prove identiche cambiando solo il ritardo. Le paratie iniziano a muoversi subito.',
  'Controlla prima dove finisce il getto principale, poi correggi uno alla volta i canali secondari.',
];
const facts = [
  'Nel modello ogni particella rappresenta 0,25 L. Il volume dei bacini più quello nei canali, nel serbatoio e nelle perdite dà sempre 100 L.',
  'Il costo dipende dall’area scavata. Se raddoppi la larghezza di un canale rettilineo, a parità di lunghezza scavi circa il doppio.',
  'Il bilancio distingue l’acqua rimasta nella mappa da quella finita negli scarichi laterali.',
  'Con 100 L iniziali, ogni litro in un bacino equivale a un punto percentuale. La ripartizione dipende anche dagli ostacoli a valle.',
  'Una barriera inclinata devia il getto. Confronta la stessa mappa prima e dopo averla ruotata.',
  'La portata media netta è il volume accumulato diviso per la durata della prova. Una paratia cambia il passaggio disponibile nel tempo.',
  'Distribuire l’acqua, proteggere le zone rosse e spendere poco sono obiettivi in competizione. Quale vincolo ti ha costretto a cambiare percorso?',
];
document.querySelector('.marble-app')!.classList.add('hydro');
document.querySelector('.editor h2')!.textContent = 'Progetta i canali';
canvas.setAttribute('aria-label', 'Scava con la pala. Frecce per spostarti, Invio per usare lo strumento.');
txt('launch', '▶  Apri la diga');
txt('coords', '100 L');
input('trace').checked = false;
input('trace').parentElement!.lastChild!.textContent = ' Griglia e flusso';
const analyse = document.createElement('button');
analyse.textContent = 'Come scorre l’acqua?  ↗';
analyse.id = 'analyse';
analyse.onclick = () => {
  if (flow?.done) panel('Il tuo esperimento', lesson(flow));
};
$('math-text').after(analyse);
const tools = document.querySelector<HTMLFieldSetElement>('#tools')!;
const litres = (n: number) => String(n).replace('.', ',') + ' L';
const tool = () => $('tool').value;
const radius = () => (tool() === 'dig' ? Number($('size').value) : 0);
function draw() {
  art.draw(l, plan, flow, input('trace').checked, cursor, radius(), previous);
}
function account() {
  const s = flow?.s ?? empty(l),
    value = points(l, s, used, mode === 2 && isSprint(cup.minutes));
  const amount = s.litres.reduce((a, b) => a + b, 0);
  txt(
    'score-line',
    '★ ' + s.stars.filter(Boolean).length + ' / ' + l.stars.length + '  ·  ' + value.total + ' / 100 punti',
  );
  txt(
    'progress',
    mode === 0
      ? 'Tutorial · ' + progress.levelScores.filter(v => v !== null).length + '/3 completate'
      : mode === 1
        ? 'Esplora · Record ' + (team().best[index]?.points ?? '—') + '/100'
        : progressLine(cup.rounds[gameId]!.best, sequence().indexOf(index)),
  );
  txt('tank', litres(s.tank));
  txt('channels', litres(s.channels));
  txt('lost', litres(s.lost));
  txt('caught', litres(amount));
  txt('duration', (flow ? flow.tick / rate : 0).toFixed(1) + ' / ' + l.seconds + ' s');
  txt(
    'coords',
    s.wet.some(Boolean)
      ? 'Zona allagata'
      : flow
        ? 'Q media ≈ ' + ((amount * rate) / Math.max(1, flow.tick)).toFixed(1) + ' L/s'
        : '36 × 36',
  );
  s.litres.forEach((v, i) => {
    txt('val' + i, litres(v));
    const bar = $('bar' + i);
    bar.style.width = v + '%';
    bar.style.background = (
      l.targets.length === 1 ? v >= l.targets[i]! - l.tol : Math.abs(v - l.targets[i]!) <= l.tol
    )
      ? '#119774'
      : '#308ae1';
  });
}
function edit() {
  used = cost(l, plan);
  txt('budget', 'Costo ' + used + ' · Obiettivo ' + l.par);
  $('undo').disabled = !history.length;
  txt('width-value', plan.opening + ' celle');
  txt('delay-value', plan.delay.toFixed(2) + ' s');
  input('width').value = String(plan.opening);
  input('delay').value = String(plan.delay);
  $('launch').disabled =
    !engine || !!flow || !!drag || !used || (mode === 0 && progress.status === 'completed');
  art.ground(l, plan);
  draw();
  account();
}
function stop() {
  if (flow && !flow.done) record('abandoned');
  flow = undefined;
  previous = undefined;
  paused = false;
  drag = undefined;
  cursor = undefined;
  tools.disabled = false;
  $('marble-math').hidden = true;
  $('pause').disabled = true;
  txt('pause', 'Pausa');
}
function openLevel(i: number) {
  index = i;
  l = levels[i]!;
  plan = (mode === 2 ? projects.get(i) : undefined) ?? fresh(l);
  history = [];
  labels();
  $('tool').value = 'dig';
  $('size').value = '2';
  $('size').disabled = false;
  $('tool').disabled = l.chapter < 4;
  $('gates').hidden = l.chapter < 4;
  $('time-control').hidden = l.chapter < 5;
  $('water-targets').innerHTML = l.targets
    .map((t, j) => {
      const low = t - l.tol,
        high = l.targets.length === 1 ? 100 : t + l.tol;
      return (
        '<div><div class="row"><span>Bacino ' +
        names[j] +
        ' · ' +
        (high === 100 ? 'almeno ' + low + ' L' : t + ' ± ' + l.tol + ' L') +
        '</span><b id="val' +
        j +
        '"></b></div><div class="trackbar"><b id="bar' +
        j +
        '"></b><span style="left:' +
        low +
        '%;width:' +
        (high - low) +
        '%"></span></div></div>'
      );
    })
    .join('');
  txt(
    'marble-status',
    l.moving.length
      ? 'Le paratie si muovono già durante il ritardo.'
      : 'Trascina la pala nella terra marrone.',
  );
  edit();
  window.scrollTo(0, 0);
}
function remember(p: Plan) {
  history.push(p);
  if (history.length > 100) history.shift();
}
function apply(a: Point, b: Point) {
  if (tool() === 'fork') {
    const v: Point = [b[0], b[1] + 2];
    stroke(plan, v, [b[0] - 3, b[1] - 2], 0, true);
    stroke(plan, v, [b[0] + 3, b[1] - 2], 0, true);
  } else stroke(plan, a, b, radius(), tool() === 'wall');
}
function changed(before: Plan) {
  if (before.cells.some((v, i) => v !== plan.cells[i])) remember(before);
  txt('marble-status', 'Premi Apri la diga quando il progetto è pronto.');
  edit();
}
canvas.onpointerdown = (e) => {
  if (flow || drag || e.button !== 0) return;
  e.preventDefault();
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  const a = locate(canvas, e);
  cursor = a;
  drag = { id: e.pointerId, start: a, last: a, before: structuredClone(plan) };
  apply(a, a);
  edit();
};
canvas.onpointermove = (e) => {
  if (flow) return;
  cursor = locate(canvas, e);
  if (drag?.id === e.pointerId) {
    if (tool() !== 'dig') plan = structuredClone(drag.before);
    apply(tool() === 'dig' ? drag.last : drag.start, cursor);
    drag.last = cursor;
    edit();
  } else draw();
};
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) {
    const before = drag.before;
    drag = undefined;
    changed(before);
  }
};
canvas.onpointerleave = () => {
  if (!drag) {
    cursor = undefined;
    draw();
  }
};
canvas.onkeydown = (e) => {
  if (flow || drag) return;
  const [x, y] = cursor ?? [18, 28];
  if (e.key === 'Enter') {
    e.preventDefault();
    const p = structuredClone(plan);
    apply([x, y], [x, y]);
    changed(p);
    return;
  }
  if (!e.key.startsWith('Arrow')) return;
  e.preventDefault();
  cursor = [
    Math.max(1, Math.min(34, x + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'))),
    Math.max(10, Math.min(28, y + Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown'))),
  ];
  draw();
};
$('tool').onchange = () => {
  $('size').disabled = tool() !== 'dig';
  txt(
    'marble-status',
    tool() === 'fork'
      ? 'Tocca il centro del divisore.'
      : tool() === 'wall'
        ? 'Trascina tra i due estremi della barriera.'
        : 'Trascina per scavare o rimuovere una barriera.',
  );
  draw();
};
for (const id of ['width', 'delay'])
  input(id).oninput = () => {
    if (flow) return;
    remember(structuredClone(plan));
    plan.opening = Number(input('width').value);
    plan.delay = Number(input('delay').value);
    edit();
  };
$('undo').onclick = () => {
  const p = history.pop();
  if (p) {
    plan = p;
    edit();
  }
};
$('clear').onclick = () => {
  remember(plan);
  plan = fresh(l);
  edit();
};
input('trace').onchange = draw;
$('restart').onclick = () => {
  stop();
  edit();
  txt('marble-status', 'Progetto conservato. Puoi modificarlo e riprovare.');
};
function record(state: 'abandoned' | 'concluded' | 'numeric-error') {
  if (mode !== 0 || !flow || progress.status === 'completed') return;
  if (progress.status === 'not-started') {
    progress.gameVersion = '2.0.0';
    progress.levelVersions = Array(3).fill('2.0.0');
    progress.scoringVersion = 'hydro-v2';
  }
  if (
    recordSharedAttempt(session, 'ruscello', index, {
      attemptId: crypto.randomUUID(),
      levelId: 'hydro-0' + (index + 1),
      levelVersion: '2.0.0',
      maximum: 100,
      state,
      score: state === 'concluded' ? points(l, flow.s, used).total : 0,
      startedAt: new Date(started).toISOString(),
      concludedAt: new Date().toISOString(),
      details: {
        ...flow.s,
        used,
        opening: plan.opening,
        delay: plan.delay,
        simulatedSeconds: flow.tick / rate,
      },
    })
  )
    void persistSharedSession(session);
}
function complete(f: Flow) {
  const r = team().race;
  if (mode === 2 && r && Date.now() >= r.until) {
    finish(r);
    return;
  }
  const v = points(l, f.s, used, mode === 2 && isSprint(cup.minutes)),
    result = { points: v.total, used, complete: v.water === 50 && v.stars === 20 && !!v.safe };
  if (mode === 0) record('concluded');
  else {
    const best = mode === 2 ? r!.results : team().best;
    if (better(result, best[index])) best[index] = result;
    if (mode === 2) submitScore(session, gameId, r!.list.indexOf(index), best[index]!.points);
    save();
  }
  account();
  $('pause').disabled = true;
  $('marble-math').hidden = false;
  const done = mode === 0 && progress.status === 'completed';
  $('marble-game-finale').hidden = !done;
  $('retry').hidden = done;
  txt('marble-game-summary', session.teamName + ' · ' + grade(progress.total) + '. Tutorial concluso.');
  txt(
    'math-title',
    result.complete
      ? 'Missione riuscita!'
      : f.s.wet.some(Boolean)
        ? 'Zona allagata'
        : v.water < 50
          ? 'Controlla i volumi'
          : 'Mancano delle stelle',
  );
  txt(
    'math-text',
    'Acqua ' +
      v.water +
      '/50 · Stelle ' +
      v.stars +
      '/20 · Sicurezza ' +
      v.safe +
      '/10 · Costo ' +
      v.efficiency +
      '/20',
  );
  txt(
    'math-detail',
    facts[l.chapter] +
      ' ' +
      f.s.litres.join(' + ') +
      ' L nei bacini, ' +
      litres(f.s.channels) +
      ' nei canali, ' +
      litres(f.s.tank) +
      ' nel serbatoio e ' +
      litres(f.s.lost) +
      ' negli scarichi.',
  );
  txt(
    'continue',
    done
      ? session.state === 'completed'
        ? 'Vedi risultato →'
        : 'Torna ai giochi →'
      : index === sequence().at(-1)
        ? mode === 2
          ? 'Riepilogo →'
          : 'Livelli →'
        : 'Continua →',
  );
  txt('marble-status', 'Prova conclusa · ' + v.total + ' / 100 punti');
  if (mode === 2) {
    const gaps = l.targets.map((target, i) => {
      const diff = target - f.s.litres[i]!;
      if (diff > l.tol) return names[i] + ' · mancano ' + (diff - l.tol) + ' L';
      if (l.targets.length > 1 && diff < -l.tol) return names[i] + ' · togli ' + (-diff - l.tol) + ' L';
      return '';
    }).filter(Boolean);
    txt('math-detail', f.s.wet.some(Boolean) ? 'Proteggi le zone rosse per recuperare i bonus.' :
      gaps.join(' · ') || (v.stars < 20 ? 'Fai passare almeno 2 L insieme su ogni stella.' :
      used > l.par ? 'Prova a risparmiare ' + (used - l.par) + ' celle.' : 'Tutti gli obiettivi raggiunti.'));
  }
}
$('launch').onclick = () => {
  if (!engine || drag || flow || !used || (mode === 0 && progress.status === 'completed')) return;
  try {
    started = Date.now();
    const f = new Flow(engine, l, plan);
    flow = f;
    cursor = undefined;
    $('launch').disabled = true;
    tools.disabled = true;
    $('pause').disabled = mode === 2;
    txt('marble-status', 'Acqua in movimento · Riparti conserva il progetto.');
    let last = performance.now(),
      due = 0;
    function frame(now: number) {
      if (flow !== f) return;
      if (!paused) due += Math.min(0.1, (now - last) / 1000) * rate;
      last = now;
      try {
        const until = performance.now() + 12;
        if (!paused)
          while (!f.done && f.tick < due && performance.now() < until) {
            if (f.tick % 4 === 3) previous = f.pos;
            f.advance();
          }
        draw();
        account();
        if (f.done) complete(f);
        else requestAnimationFrame(frame);
      } catch (e) {
        if (!f.done) record('numeric-error');
        flow = undefined;
        stop();
        edit();
        txt(
          'marble-status',
          'Simulazione interrotta. Modifica il passaggio e riprova. ' + (e as Error).message,
        );
      }
    }
    requestAnimationFrame(frame);
  } catch (e) {
    stop();
    edit();
    txt('marble-status', (e as Error).message);
  }
};
document.addEventListener('keydown', (e) => {
  if (
    e.altKey ||
    e.repeat ||
    document.querySelector('dialog[open]') ||
    (e.target as HTMLElement)?.matches('input,select,textarea')
  )
    return;
  const id =
    e.code === 'Space'
      ? 'launch'
      : e.code === 'KeyR' && !e.ctrlKey && !e.metaKey
        ? 'restart'
        : e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)
          ? 'undo'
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
  const explore =
    requested === 'explore' ||
    progress.status === 'completed' ||
    (progress.status === 'in-progress' && progress.scoringVersion !== 'hydro-v2');
  navigate(
    explore ? 1 : 0,
    explore
      ? 3
      : Math.max(
          0,
          progress.levelScores.findIndex((v) => v === null),
        ),
  );
  if (requested === 'tournament') tournament();
  else if (explore) selectLevel();
}
Engine.load(new URL(__RUSCELLO_ENGINE_PATH__ + '/ruscello.js', document.baseURI).href)
  .then((e) => {
    engine = e;
    if ($('start-race')) {
      $('start-race').disabled = false;
      txt('start-race', 'Avvia il cronometro →');
    }
    edit();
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
