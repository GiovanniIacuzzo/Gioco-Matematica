import {gameStore,scopedKey} from '../../../shared/session/profile.ts';
import { piece } from './pieces.ts';
import { createBoard, colors, pretty, color } from './board.ts';
import {
  position,
  play,
  legal,
  uci,
  replay,
  check,
  refute,
  square,
  index,
  balance,
  type Move,
  type Position,
} from './engine.ts';
import { planning, restore, score, captures, evaluate, type Game } from './match.ts';
import { training, tutorial, chapters, puzzle, type Puzzle } from './puzzles.ts';
import { formatTime, updateClock, progressLine, deliveryPrompt, briefing } from '../../../shared/sprint.ts';
import type { Heat } from '../../../shared/cup.ts';
export type Result = { name: string; best: Heat['best']; elapsed: number };
export type Api = {
  key: string;
  team: string;
  code: string;
  minutes: number;
  mode: string;
  race: string[];
  heat(): Heat | undefined;
  start(): boolean;
  deadline(): number;
  submit(i: number, v: number): void;
  finish(): void;
  home(): void;
  switchMode(mode: string): void;
  results(): Result[];
};
const get = (id: string) => document.getElementById(id)!;
const btn = (id: string) => get(id) as HTMLButtonElement;
const sum = (v: Heat['best']) => v.reduce<number>((s, n) => s + (n ?? 0), 0);
const dialog = (id: string) => get(id) as HTMLDialogElement;
const sleep = (n: number) => new Promise((resolve) => setTimeout(resolve, n));
const signed = (n: number) => (n > 0 ? '+' + n : String(n));
function sound() {
  let ctx: AudioContext | undefined,
    enabled = false;
  const button = btn('sound');
  function tick(capture = false) {
    if (!enabled || !ctx) return;
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    o.type = 'triangle';
    o.frequency.setValueAtTime(capture ? 310 : 480, now);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.07);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    o.connect(gain);
    gain.connect(ctx.destination);
    o.start();
    o.stop(now + 0.1);
  }
  button.onclick = () => {
    try {
      ctx ??= new AudioContext();
      void ctx.resume();
      enabled = !enabled;
      button.textContent = enabled ? 'Audio ✓' : 'Audio';
      button.setAttribute('aria-pressed', String(enabled));
      tick();
    } catch {
      button.disabled = true;
    }
  };
  return tick;
}
export function mount(api: Api) {
  const active = () => api.heat()?.end === null;
  const race = active() || api.mode === 'tournament',
    explore = !race && api.mode === 'explore';
  const list = race ? api.race : explore ? training : tutorial;
  const mode = race ? 'Torneo' : explore ? 'Esplora' : 'Tutorial';
  document.title = 'Scacco Tattico · ' + mode;
  get('app').innerHTML = `<main class="tactics">
 <header><button id="leave">← Menu</button><span class="brand">${piece('N')}</span><strong>Scacco Tattico</strong><small id="team"></small>
 <button id="sound" aria-pressed="false">Audio</button><button id="rank">Classifica</button><button data-recover id="recover" title="Ripristino" aria-label="Ripristino">↻</button></header>
 <section id="stage"></section>
 <dialog id="ranking"><form method="dialog"><button>Chiudi</button></form><h2>Classifica locale</h2><p id="event"></p><ol></ol><p>Solo gare consegnate su questo dispositivo. A parità di punti precede la squadra più veloce.</p><button id="export">Esporta CSV</button></dialog>
 </main>`;
  get('team').textContent = api.team;
  btn('leave').onclick = api.home;
  const tick = sound();
  function ranks() {
    const r = api.results().sort((a, b) => sum(b.best) - sum(a.best) || a.elapsed - b.elapsed);
    get('event').textContent = api.code + ' · ' + api.minutes + ' minuti · ' + r.length + ' risultati';
    const ol = get('ranking').querySelector('ol')!;
    ol.replaceChildren();
    for (const x of r) {
      const li = document.createElement('li');
      li.textContent = x.name + ' · ' + sum(x.best) + '/500 · ' + formatTime(Math.floor(x.elapsed / 1000));
      ol.append(li);
    }
    btn('export').disabled = !r.length;
    btn('export').onclick = () => {
      const rows = [
        'Squadra;P1;P2;P3;P4;P5;Totale;Millisecondi',
        ...r.map((x) =>
          [
            '"' + x.name.replace(/^([\s=+@-])/, "'$1").replaceAll('"', '""') + '"',
            ...x.best,
            sum(x.best),
            x.elapsed,
          ].join(';'),
        ),
      ];
      const a = document.createElement('a');
      a.download = 'Scacchi-' + api.code + '-' + api.minutes + '.csv';
      a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv' }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    dialog('ranking').showModal();
  }
  btn('rank').onclick = ranks;
  if (race && !active()) {
    if (api.heat()) return api.home();
    get('stage').innerHTML =
      `<article class="brief"><small>Torneo · ${api.minutes} minuti</small><h1>Cinque prove, una squadra</h1>
 <p>${briefing(api.minutes)}</p>
 <ol>${list.map((id,i)=>'<li><b>'+['Conquista','Attacco','Strategia','Combinazione','Previsione'][i]+'</b> · '+puzzle(id).title+'</li>').join('')}</ol>
 <p>Nelle prime quattro prove il rivale risponde da solo. Nella quinta muovi entrambi i colori e conferma il piano prima della scadenza.</p>
 <p>Ogni errore costa 5 punti, fino a 25 per prova. Le mosse illegali e le modifiche alla bozza sono gratuite. Il record resta valido. Il tempo scorre anche se esci.</p>
 <button id="start" class="go">Avvia il torneo · ${api.minutes}:00</button></article>`;
    btn('start').onclick = () => {
      if (api.start()) start();
    };
  } else start();
  function start() {
    const key = 'tactics:v2:' + api.key + ':' + mode + ':' + (race ? api.heat()!.start : 0);
    let raw = null;
    try {
      raw = gameStore().getItem(scopedKey(key));
    } catch {}
    const match = restore(list, raw, race);
    const games = match.games;
    let game: Game,
      p: Puzzle,
      s: Position,
      side: boolean,
      plan = false,
      busy = false,
      hint = 0,
      pen = -1,
      closed = false,
      clock = 0;
    get('stage').innerHTML = `<div class="game">
 <div class="boardbox"><div id="board" aria-label="Scacchiera"></div><svg id="arrows" viewBox="0 0 800 800" aria-hidden="true"></svg></div>
 <article class="panel">
 <div class="topline"><small>${mode}</small><span id="side"></span><b id="timer"></b></div>
 <div id="progress"></div><nav id="tabs"></nav>
 <div class="task"><h1 id="task"></h1><p id="goal"></p></div>
 <div id="material"><span id="captures"></span><span id="gain"></span><div><i></i></div></div>
 <div id="line"></div><p role="status" id="feedback"></p>
 <div class="tools"><button id="draw" title="Frecce e cerchi">Disegna</button><button id="ink" title="Cambia colore"></button><button id="erase" title="Cancella segni">Pulisci</button><button id="again">↻ Riparti</button></div>
 <div class="actions"><button id="hint">Indizio</button><button id="undo">Annulla</button><button id="run" class="go">Esegui piano</button><button id="next" class="go">Avanti →</button></div>
 ${race ? '<button id="deliver">Consegna torneo</button>' : ''}
 <span id="warning"></span>
 </article></div>
 <dialog id="promotion"><strong>Promuovi il pedone</strong><div></div></dialog>
 <dialog id="levels"><form method="dialog"><button>Chiudi</button></form><h2>Allenamento</h2><div></div></dialog>
 <dialog id="confirm"><h2>Consegna torneo</h2><strong id="race-clock"></strong><p></p><button id="back">Continua</button> <button class="go" id="yes">Consegna</button></dialog>`;
    const board = createBoard(get('board'), dialog('promotion'), (m) => void move(m), msg, mark);
    let ink = 0;
    function save() {
      try {
        gameStore().setItem(scopedKey(key), JSON.stringify(match));
      } catch {
        get('warning').textContent = 'Memoria non disponibile. La posizione non verrà ripristinata.';
      }
    }
    function msg(text: string, kind = '') {
      get('feedback').textContent = text;
      get('feedback').className = kind;
    }
    function finish(expired = false) {
      if (closed) return;
      closed = true;
      clearInterval(clock);
      document.querySelectorAll<HTMLDialogElement>('.tactics dialog[open]').forEach((d) => d.close());
      api.finish();
      const best = api.heat()!.best;
      get('stage').innerHTML =
        `<article class="brief"><small>${expired ? 'Tempo scaduto' : 'Gara consegnata'}</small><h1>${sum(best)} / 500 punti</h1>
 <p>${best.map((n, i) => 'P' + (i + 1) + ' · ' + (n ?? 0)).join('　')}</p><p>Punteggio del gioco · ${(sum(best) / best.length).toFixed(1)} / 100</p>
 <button class="go" id="return">Torna ai giochi →</button></article>`;
      btn('return').onclick = api.home;
    }
    function expired() {
      if (closed) return true;
      if (!race) return false;
      const left = Math.max(0, Math.ceil((api.deadline() - Date.now()) / 1000));
      updateClock(get('timer'), left, api.minutes);
      if (!left) {
        finish(true);
        return true;
      }
      return false;
    }
    function confirmFinish() {
      if (expired()) return;
      get('confirm').querySelector('p')!.textContent = deliveryPrompt(api.heat()!.best);
      get('race-clock').textContent = get('timer').textContent;
      dialog('confirm').showModal();
    }
    if (race) {
      btn('deliver').onclick = confirmFinish;
      btn('yes').onclick = () => {
        if (!expired()) finish();
      };
      btn('back').onclick = () => dialog('confirm').close();
      clock = window.setInterval(expired, 250);
      if (expired()) return;
    }
    const done = (g: Game) => g.step === puzzle(g.id).moves.length;
    function levels() {
      const root = get('levels').querySelector('div')!;
      root.replaceChildren();
      chapters.forEach((title, i) => {
        const heading = document.createElement('h3');
        heading.textContent = i + 1 + ' · ' + title;
        root.append(heading);
        games.slice(i * 5, i * 5 + 5).forEach((g, j) => {
          const b = document.createElement('button');
          b.textContent = (done(g) ? '✓ ' : '') + (i * 5 + j + 1);
          b.title = (planning(g.id, false, 0) ? 'Previsione · ' : '') + puzzle(g.id).title;
          b.classList.toggle('current', g === game);
          b.onclick = () => {
            dialog('levels').close();
            load(i * 5 + j);
          };
          root.append(b);
        });
      });
      dialog('levels').showModal();
    }
    function tabs() {
      const bar = get('tabs');
      bar.innerHTML = explore
        ? '<button id="picker">' +
          chapters[Math.floor(match.slot / 5)] +
          ' · ' +
          (match.slot + 1) +
          '/30 ▾</button>'
        : games
            .map(
              (g, i) =>
                '<button class="' +
                (g === game ? 'current' : '') +
                '">' +
                (race
                  ? 'P' + (i + 1) + ' · ' + (api.heat()!.best[i] ?? '—')
                  : (done(g) ? '✓ ' : '') + 'Passo ' + (i + 1)) +
                '</button>',
            )
            .join('');
      bar.querySelectorAll('button').forEach((b, i) => {
        b.disabled = busy;
        b.onclick = explore ? levels : () => load(i);
      });
      get('progress').textContent = race
        ? progressLine(api.heat()!.best, match.slot) +
          (game.errors ? ' · −' + Math.min(25, game.errors * 5) : '')
        : '';
    }
    function info(line: string[]) {
      const base = position(p.fen),
        delta = balance(s, side) - balance(base, side);
      const tokens = captures(base, line);
      get('captures').innerHTML = tokens.length
        ? 'Presi ' + tokens.map((x) => piece(x)).join('')
        : 'Materiale';
      get('gain').textContent = 'Saldo ' + signed(balance(s, side)) + ' · Guadagno ' + signed(delta);
      get('material').title =
        'Valori in pedoni. Donna 9, torre 5, alfiere e cavallo 3, pedone 1. Saldo rispetto al rivale e guadagno dalla posizione iniziale.';
      get('material').querySelector('i')!.style.width =
        Math.max(2, Math.min(98, 50 + balance(s, side) * 2)) + '%';
    }
    function render(line = plan && !done(game) ? game.draft : p.moves.slice(0, game.step), animate = false) {
      tabs();
      board.render(s, side, line.at(-1) ?? '', game.marks, busy || done(game), animate);
      info(line);
      get('side').textContent = done(game)
        ? '✓ Risolto'
        : color(s.side) + (s.side === side ? ' · tu' : ' · rivale');
      get('task').textContent =
        (plan && !race
          ? 'Previsione · '
          : race
            ? ['Conquista', 'Attacco', 'Strategia', 'Combinazione', 'Previsione'][match.slot] + ' · '
            : '') + p.title;
      get('goal').textContent = plan
        ? 'Muovi entrambi i colori. Dai scacco a ogni tuo turno.'
        : p.kind === 'mate' && game.id !== 'start-mate'
          ? 'Dai scacco a ogni tua mossa fino al matto.'
          : p.tip;
      get('line').innerHTML = p.moves
        .map(
          (_, i) =>
            '<span class="' +
            (i % 2 ? 'reply' : '') +
            '">' +
            (line[i] ? pretty(line[i]!) : i % 2 ? 'Rivale' : 'Tu') +
            '</span>',
        )
        .join('');
      for (const id of ['again', 'hint', 'undo', 'run', 'next', 'draw', 'ink', 'erase'])
        btn(id).disabled = busy;
      btn('hint').hidden = race || done(game);
      btn('hint').textContent = hint ? 'Mostra mossa' : 'Indizio';
      btn('run').hidden = btn('undo').hidden = !plan || done(game);
      btn('run').disabled = busy || game.draft.length !== p.moves.length;
      btn('undo').disabled = busy || !game.draft.length;
      btn('next').hidden = !done(game);
      btn('next').textContent = games.every(done)
        ? race
          ? 'Riepilogo →'
          : explore
            ? 'Menu →'
            : 'Esplora →'
        : 'Avanti →';
      get('board').classList.toggle('won', done(game));
    }
    function drawMode(n: number) {
      pen = n;
      board.annotate(pen);
      btn('draw').setAttribute('aria-pressed', String(pen >= 0));
      btn('draw').textContent = pen >= 0 ? 'Muovi' : 'Disegna';
      btn('ink').style.setProperty('--ink', colors[ink]!);
      btn('ink').setAttribute(
        'aria-label',
        'Colore ' + ['verde', 'rosso', 'blu', 'giallo'][ink] + '. Cambia colore',
      );
    }
    function mark(from: number, to: number) {
      if (busy) return;
      const i = game.marks.findIndex((a) => a.from === from && a.to === to);
      if (i >= 0) game.marks.splice(i, 1);
      else {
        if (game.marks.length === 40) game.marks.shift();
        game.marks.push({ from, to, color: ink });
      }
      save();
      board.paint(game.marks);
    }
    function load(i: number) {
      if (busy || expired()) return;
      match.slot = i;
      game = games[i]!;
      p = puzzle(game.id);
      hint = 0;
      plan = planning(game.id, race, i);
      side = position(p.fen).side;
      s = replay(p.fen, plan && !done(game) ? game.draft : p.moves.slice(0, game.step));
      drawMode(-1);
      render();
      save();
      msg(
        done(game)
          ? p.why
          : plan
            ? 'Prevedi anche le risposte. Puoi annullare prima di eseguire.'
            : game.step
              ? 'Tocca di nuovo a te.'
              : 'Scegli un pezzo, poi la casa di arrivo.',
      );
    }
    function success() {
      const delta = balance(s, side) - balance(position(p.fen), side);
      const tokens = captures(position(p.fen), p.moves);
      const lost = tokens
        .filter((x) => (x === x.toUpperCase()) === side)
        .reduce(
          (n, x) => n + ({ p: 1, b: 3, n: 3, r: 5, q: 9 } as Record<string, number>)[x.toLowerCase()]!,
          0,
        );
      const gain = lost
        ? 'Presi ' + (delta + lost) + ' − ceduti ' + lost + ' = ' + signed(delta) + '. '
        : 'Guadagno ' + signed(delta) + '. ';
      msg(
        (p.kind === 'mate' ? 'Scacco matto! ' : gain) +
          (race ? 'Record ' + (api.heat()!.best[match.slot] ?? 0) + '/100' : p.why),
        'win',
      );
    }
    function animateMove(m: Move, line: string[]) {
      tick(s.board[m[1]] !== '.');
      s = play(s, m);
      render(line, true);
    }
    async function move(m: Move) {
      if (busy || done(game) || expired()) return;
      const code = uci(m);
      hint = 0;
      if (plan) {
        if (game.draft.length >= p.moves.length) return;
        game.draft.push(code);
        save();
        animateMove(m, game.draft);
        msg(
          game.draft.length === p.moves.length
            ? 'Piano pronto. Premi Esegui piano.'
            : !legal(s).length
              ? 'Partita terminata prima del previsto. Annulla la mossa.'
              : s.side === side
                ? 'Ora scegli il tuo attacco.'
                : 'Come risponderà il rivale? Muovi i suoi pezzi.',
        );
        return;
      }
      const step = game.step;
      if (code !== p.moves[step]) {
        if (race) {
          game.step = 0;
          game.errors++;
          game.marks = [];
          load(match.slot);
          msg(
            'Sequenza errata. ' +
              (game.errors <= 5 ? '−5 punti. ' : 'Penalità massima raggiunta. ') +
              'Riprova.',
            'wrong',
          );
          return;
        }
        busy = true;
        const before = s;
        const line = [...p.moves.slice(0, step), code];
        animateMove(m, line);
        const checking = check(s);
        const reply = refute(s, Math.floor((p.moves.length - step) / 2), p.kind === 'mate');
        let why = p.kind === 'mate' && !checking ? 'Manca lo scacco.' : 'Cerca la combinazione indicata.';
        await sleep(420);
        if (reply) {
          const [a, b] = reply;
          const king = s.board[a]!.toLowerCase() === 'k';
          const capture = s.board[b] !== '.';
          if ((checking || capture) && !(p.kind === 'mate' && !checking)) {
            why =
              (capture ? 'Il rivale cattura in ' : king ? 'Il re fugge in ' : 'Il rivale blocca in ') +
              square(b) +
              '.';
            animateMove(reply, [...line, uci(reply)]);
          }
        }
        msg(why + ' Riprova.', 'wrong');
        await sleep(1050);
        s = before;
        busy = false;
        render();
        return;
      }
      const complete = step + 1 === p.moves.length;
      game.step = step + (complete ? 1 : 2);
      game.marks = [];
      if (race) api.submit(match.slot, score(step + 1, p.moves.length, game.errors));
      save();
      busy = !complete;
      animateMove(m, p.moves.slice(0, step + 1));
      if (complete) {
        success();
        return;
      }
      msg('Scacco! Il rivale risponde…');
      await sleep(620);
      if (expired()) return;
      const reply = p.moves[step + 1]!;
      const r = legal(s).find((x) => uci(x) === reply)!;
      busy = false;
      animateMove(r, p.moves.slice(0, game.step));
      msg('Risposta ' + pretty(reply) + '. Tocca a te.');
    }
    async function execute() {
      if (busy || expired() || game.draft.length !== p.moves.length) return;
      busy = true;
      drawMode(-1);
      const line = game.draft.slice();
      const { prefix, complete } = evaluate(line, p.moves);
      if (race && !complete) game.errors++;
      game.draft = [];
      game.marks = [];
      if (complete) game.step = p.moves.length;
      if (race && prefix) api.submit(match.slot, score(prefix, p.moves.length, game.errors));
      save();
      s = position(p.fen);
      render([]);
      msg('Verifica del piano…');
      for (let i = 0; i < Math.min(line.length, prefix + 1); i++) {
        await sleep(470);
        if (expired()) return;
        const m = legal(s).find((m) => uci(m) === line[i])!;
        animateMove(m, line.slice(0, i + 1));
      }
      if (!complete) {
        msg('Il piano si interrompe al passo ' + (prefix + 1) + '.', 'wrong');
        await sleep(800);
        if (expired()) return;
        if (!race) {
          game.draft = line.slice(0, prefix);
          save();
        }
        busy = false;
        load(match.slot);
        msg(
          'Passo ' + (prefix + 1) + ' errato. ' + (prefix % 2 ? 'Rivedi la difesa.' : 'Rivedi l’attacco.'),
          'wrong',
        );
      } else {
        busy = false;
        render();
        success();
      }
    }
    btn('draw').onclick = () => drawMode(pen < 0 ? ink : -1);
    btn('ink').onclick = () => {
      ink = (ink + 1) % 4;
      drawMode(ink);
    };
    btn('erase').onclick = () => {
      game.marks = [];
      save();
      board.paint([]);
    };
    btn('run').onclick = () => void execute();
    btn('undo').onclick = () => {
      game.draft.pop();
      load(match.slot);
    };
    btn('again').onclick = () => {
      game.step = 0;
      game.draft = [];
      game.marks = [];
      load(match.slot);
    };
    btn('hint').onclick = () => {
      if (race || done(game) || busy) return;
      if (plan) {
        const { prefix, complete } = evaluate(game.draft, p.moves);
        if (prefix !== game.draft.length || complete) {
          msg(
            complete
              ? 'Sequenza pronta. Premi Esegui piano.'
              : 'Annulla fino al passo ' + (prefix + 1) + ' e riprova.',
          );
          return;
        }
      }
      const code = p.moves[plan ? game.draft.length : game.step]!;
      drawMode(-1);
      board.select(index(code));
      msg(
        hint++
          ? pretty(code)
          : p.kind === 'mate' && p.tip && !game.step
            ? p.tip
            : 'Muovi il pezzo in ' + code.slice(0, 2) + '.',
      );
      btn('hint').textContent = 'Mostra mossa';
    };
    btn('next').onclick = () => {
      if (games.every(done)) return race ? confirmFinish() : explore ? api.home() : api.switchMode('explore');
      let i = match.slot;
      do i = (i + 1) % games.length;
      while (done(games[i]!));
      load(i);
    };
    load(match.slot);
  }
}
