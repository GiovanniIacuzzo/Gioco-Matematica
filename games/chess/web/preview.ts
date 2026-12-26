import { mount, type Result } from './ui.ts';
import { piece } from './pieces.ts';
import { slot } from '../../../shared/chessSlots.ts';
import {
  createCup,
  stages,
  startHeat,
  recordHeat,
  closeHeat,
  deadlineOf,
  type Cup,
} from '../../../shared/cup.ts';
const app = document.getElementById('app')!;
const root = 'tactics:preview:v2';
function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(root + key) ?? 'null') ?? initial;
  } catch {
    return initial;
  }
}
function save(k: string, data: unknown) {
  try {
    localStorage.setItem(root + k, JSON.stringify(data));
  } catch {}
}
let cup = read<Cup>('cup', createCup('SFIDA', 8));
let team = read('name', 'Squadra 1');
let rows = read<(Result & { minutes: number })[]>('rows', []);
const heat = () => cup.rounds.chess;
function home() {
  app.innerHTML = `<main class="tactics"><article class="brief"><div style="width:60px">${piece('N')}</div><small>Prova locale · SFIDA</small><h1>Scacco Tattico</h1>
 <p>Seleziona un pezzo e la destinazione oppure trascina. Usa Disegna per ragionare sulla scacchiera.</p>
 <p><button id="tutorial">Tutorial</button> <button id="explore">Esplora · 30 puzzle</button></p>
 <p><label>Squadra <input id="name" maxlength="24" style="font:inherit;width:55%"></label></p>
 <p><label>Durata <select id="duration" style="font:inherit"><option>5</option><option selected>8</option><option>10</option></select> minuti</label></p>
 <button class="go" id="race">Torneo a tempo →</button><p>Anteprima autonoma. La classifica resta in questo browser se la memoria locale è abilitata.</p></article></main>`;
  const name = document.querySelector<HTMLInputElement>('#name')!;
  name.value = team;
  const active = heat()?.end === null;
  const duration = document.querySelector<HTMLSelectElement>('#duration')!;
  duration.value = String(cup.minutes);
  if (active) {
    for (const el of app.querySelectorAll<HTMLButtonElement>('button:not(#race)')) el.disabled = true;
    name.disabled = duration.disabled = true;
    document.getElementById('race')!.textContent = 'Riprendi gara · il tempo scorre';
  }
  document.getElementById('tutorial')!.onclick = () => openMode('classic');
  document.getElementById('explore')!.onclick = () => openMode('explore');
  document.getElementById('race')!.onclick = () => {
    if (!active) {
      team = name.value.trim() || 'Squadra 1';
      cup = createCup('SFIDA', Number(duration.value));
      save('name', team);
    }
    openMode('tournament');
  };
}
function openMode(mode: string) {
  const key = mode === 'tournament' ? 'demo-' + cup.minutes : 'demo';
  mount({
    mode,
    team,
    key,
    minutes: cup.minutes,
    code: cup.code,
    race: stages(cup.code, 'chess', cup.minutes).map(slot),
    heat,
    start() {
      startHeat(cup, 'chess');
      save('cup', cup);
      return true;
    },
    deadline: () => deadlineOf(cup, heat()!),
    submit(i, v) {
      recordHeat(cup, 'chess', i, v);
      save('cup', cup);
    },
    finish() {
      if (!closeHeat(cup, 'chess')) return;
      save('cup', cup);
      rows.push({
        minutes: cup.minutes,
        name: team,
        best: heat()!.best,
        elapsed: heat()!.end! - heat()!.start,
      });
      save('rows', rows);
    },
    results: () => rows.filter((r) => r.minutes === cup.minutes),
    home: () => location.reload(),
    switchMode: openMode,
  });
  document.getElementById('recover')!.onclick = () => location.reload();
}
if (heat()?.end === null) openMode('tournament');
else home();
