import { check, position, legal, play, square, uci, white } from './engine.mjs';
import { puzzles, training, pointsFor } from './puzzles.mjs';
import { piece } from './pieces.mjs';

const names = { k: 're', q: 'donna', b: 'alfiere', r: 'torre', n: 'cavallo', p: 'pedone' };
const label = (p) => names[p.toLowerCase()] + ' ' + (white(p) ? '· Bianco' : '· Nero');
const get = (id) => document.getElementById(id);
const pretty = (m) => m.slice(0, 2) + ' → ' + m.slice(2, 4) + (m[4] ? ' · ' + names[m[4]] : '');
export function mount(api) {
  const root = get('app');
  const active = () => api.heat()?.end === null;
  const race = active() || api.mode === 'tournament';
  const explore = api.mode === 'explore' && !race;
  const list = race ? api.race : explore ? training : [0, 1, 2];
  const mode = race ? 'Torneo' : explore ? 'Esplora' : 'Tutorial';
  document.title = 'Scacco Tattico · ' + mode;
  root.innerHTML = `<main class="tactics">
    <header><span class="brand">${piece('N')}</span><strong>Scacco Tattico</strong><small id="team"></small>
    <button id="leave">← Menu</button><button data-recover title="Ripristino" aria-label="Ripristino">↻</button></header>
    <section id="stage"></section></main>`;
  get('team').textContent = api.team;
  get('leave').onclick = api.home;
  if (race && !active()) {
    if (api.heat()) return api.home();
    get('stage').innerHTML =
      `<article class="brief"><div>${piece('N')}</div><small>TORNEO · ${api.minutes} MINUTI</small>
    <h1>Tre posizioni, un solo timer</h1><p>${list.map((id) => puzzles[id].title).join(' &nbsp; / &nbsp; ')}</p>
    <p>Dai scacco a ogni mossa. L’avversario risponde da solo. Una mossa sbagliata riporta alla posizione iniziale della prova.</p>
    <p>Ogni passo corretto vale una parte dei 100 punti. Puoi cambiare prova e conservi il record. Il tempo scorre anche se esci.</p>
    <button id="start" class="go">Avvia il torneo · ${api.minutes}:00</button></article>`;
    get('start').onclick = () => {
      if (api.start()) start();
    };
  } else start();

  function start() {
    get('stage').innerHTML = `<div class="game">
      <div class="boardbox"><div id="board" aria-label="Scacchiera"></div>
      <dialog id="promotion"><strong>Promuovi il pedone</strong><div></div></dialog></div>
      <article><div class="row"><small>${mode}</small><b id="timer"></b></div>
      <nav id="tabs"></nav>
      <div id="side"></div><h1 id="task"></h1><p id="goal"></p>
      <div id="line"></div><p role="status" id="feedback"></p>
      <div class="buttons"><button id="again">↺ Riparti</button><button id="hint">Indizio</button></div>
      <button class="go" id="next"></button>
      ${race ? '<button id="deliver">Consegna torneo</button>' : ''}</article></div>`;
    const board = get('board'),
      dialog = get('promotion');
    const states = list.map((id) => ({ id, step: 0, done: false }));
    let slot = 0,
      game,
      puzzle,
      state,
      selected = -1,
      hint = 0,
      waiting = false,
      drag = null;
    let clock;
    function expired() {
      if (!race) return false;
      const t = Math.max(0, Math.ceil((api.deadline() - Date.now()) / 1000));
      get('timer').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
      get('timer').classList.toggle('urgent', t <= 60);
      if (!t) {
        clearInterval(clock);
        api.finish(true);
        return true;
      }
      return false;
    }
    if (race) {
      clock = setInterval(expired, 250);
      if (expired()) return;
      get('deliver').onclick = () => {
        if (!expired()) api.finish(false);
      };
    }
    function tabs() {
      get('tabs').innerHTML = states
        .map(
          ({ id, done }, i) =>
            `<button class="${i === slot ? 'current' : ''}" ${waiting ? 'disabled' : ''} title="${puzzles[id].title}">${race ? 'P' + (i + 1) + ' · ' + (api.heat().best[i] ?? '—') : done ? '✓' : i + 1}</button>`,
        )
        .join('');
      Array.from(get('tabs').children).forEach((el, i) => (el.onclick = () => load(i)));
      if (!race) get('timer').textContent = slot + 1 + ' / ' + list.length;
    }
    function message(text, kind = '') {
      get('feedback').className = kind;
      get('feedback').textContent = text;
    }
    function load(i) {
      if (waiting || expired()) return;
      slot = i;
      game = states[i];
      puzzle = puzzles[game.id];
      state = position(puzzle.fen);
      for (const move of puzzle.moves.slice(0, game.step))
        state = play(
          state,
          legal(state).find((m) => uci(m) === move),
        );
      hint = 0;
      selected = -1;
      get('side').innerHTML =
        '<i class="' +
        (puzzle.fen.endsWith('w') ? 'light' : 'dark') +
        '"></i> Giochi con il ' +
        (puzzle.fen.endsWith('w') ? 'Bianco' : 'Nero');
      get('task').textContent = puzzle.title;
      get('goal').textContent =
        !puzzle.mate || game.id === 2 ? puzzle.tip : 'Dai scacco a ogni mossa, fino al matto.';
      message(
        game.done
          ? puzzle.why
          : game.step
            ? 'Tocca di nuovo a te.'
            : 'Scegli un pezzo, poi la casa di arrivo.',
      );
      render();
    }
    function render() {
      tabs();
      const light = puzzle.fen.endsWith('w');
      const options =
        selected < 0
          ? []
          : legal(state)
              .filter((m) => m[0] === selected)
              .map((m) => m[1]);
      const last = puzzle.moves[game.step - 1] || '';
      const threatened = check(state) ? state.board.indexOf(state.side ? 'K' : 'k') : -1;
      const prev = document.activeElement?.dataset?.sq;
      board.innerHTML = Array.from({ length: 64 }, (_, k) => {
        const i = light ? k : 63 - k,
          p = state.board[i],
          s = square(i);
        const classes = [
          ((k % 8) + (k >> 3)) % 2 ? 'olive' : 'cream',
          i === selected ? 'picked' : '',
          last.includes(s) ? 'last' : '',
          threatened === i ? 'check' : '',
          options.includes(i) ? (p === '.' ? 'dot' : 'take') : '',
        ];
        return `<button data-sq="${s}" data-i="${i}" aria-label="${s} ${p === '.' ? 'vuota' : label(p)}" class="${classes.join(' ')}">${k % 8 === 0 ? '<em>' + s[1] + '</em>' : ''}${p === '.' ? '' : piece(p)}${k >= 56 ? '<sub>' + s[0] + '</sub>' : ''}</button>`;
      }).join('');
      if (prev) board.querySelector('[data-sq="' + prev + '"]')?.focus({ preventScroll: true });
      get('line').innerHTML = Array.from(
        { length: puzzle.count },
        (_, i) =>
          '<span class="' +
          (game.step > 2 * i ? 'ok' : '') +
          '">' +
          (game.step > 2 * i ? pretty(puzzle.moves[2 * i]) : 'Mossa ' + (i + 1)) +
          '</span>',
      ).join('');
      get('again').disabled = waiting;
      get('hint').hidden = race || game.done;
      get('hint').disabled = waiting;
      get('hint').textContent = hint ? 'Mostra mossa' : 'Indizio';
      get('next').disabled = waiting;
      get('next').hidden = !game.done;
      get('next').textContent = states.every((g) => g.done)
        ? race
          ? 'Consegna · 300 / 300 →'
          : 'Torna al menu →'
        : 'Prossimo puzzle →';
    }
    function move(m) {
      if (waiting || game.done || expired()) return;
      selected = -1;
      hint = 0;
      if (uci(m) !== puzzle.moves[game.step]) {
        const reason =
          puzzle.mate && !check(play(state, m))
            ? 'Questa mossa non dà scacco.'
            : 'Questa mossa non completa la combinazione.';
        if (race) {
          game.step = 0;
          state = position(puzzle.fen);
        }
        message(reason + (race ? ' Riparti da capo.' : ''), 'wrong');
        render();
        return;
      }
      state = play(state, m);
      game.step++;
      if (race) api.submit(slot, pointsFor((game.step + 1) / 2, puzzle.count));
      if (game.step === puzzle.moves.length) {
        game.done = true;
        message(
          (puzzle.mate ? 'Scacco matto! ' : 'Obiettivo raggiunto! ') +
            (race ? '100 / 100 punti' : puzzle.why),
          'win',
        );
      } else {
        waiting = true;
        message('Scacco! L’avversario risponde…', 'win');
        setTimeout(() => {
          if (expired()) return;
          const reply = puzzle.moves[game.step++];
          state = play(
            state,
            legal(state).find((m) => uci(m) === reply),
          );
          waiting = false;
          message(
            'Risposta ' + pretty(reply) + '. ' + (!puzzle.mate ? 'Ora cattura la donna.' : 'Tocca a te.'),
          );
          render();
        }, 650);
      }
      render();
    }
    function choose(i) {
      if (waiting || game.done || expired()) return;
      const p = state.board[i];
      if (p !== '.' && white(p) === state.side) {
        selected = selected === i ? -1 : i;
        render();
        return;
      }
      if (selected < 0) return;
      const choices = legal(state).filter((m) => m[0] === selected && m[1] === i);
      if (!choices.length) {
        message('Mossa non consentita. Segui i punti o gli anelli.', 'wrong');
        return;
      }
      if (choices.length === 1) return move(choices[0]);
      const box = dialog.querySelector('div');
      box.innerHTML = choices
        .map(
          (m) =>
            '<button aria-label="' +
            names[m[2]] +
            '">' +
            piece(state.side ? m[2].toUpperCase() : m[2]) +
            '</button>',
        )
        .join('');
      Array.from(box.children).forEach(
        (b, k) =>
          (b.onclick = () => {
            dialog.close();
            move(choices[k]);
          }),
      );
      dialog.showModal();
    }
    board.onclick = (e) => {
      const cell = e.target.closest('button');
      if (cell && e.detail === 0) choose(+cell.dataset.i);
    };
    board.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || waiting || game.done) return;
      const cell = e.target.closest('button');
      if (!cell) return;
      const i = +cell.dataset.i,
        p = state.board[i];
      board.setPointerCapture(e.pointerId);
      drag = { i, x: e.clientX, y: e.clientY, own: p !== '.' && white(p) === state.side };
    };
    board.onpointermove = (e) => {
      if (!drag?.own || !e.isPrimary) return;
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(x, y) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        selected = drag.i;
        render();
      }
      const svg = board.querySelector('.picked svg');
      svg.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      svg.style.zIndex = 5;
    };
    board.onpointercancel = () => {
      drag = null;
      render();
    };
    board.onpointerup = (e) => {
      if (!drag || !e.isPrimary) return;
      const from = drag;
      drag = null;
      const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-sq]');
      if (!cell || (from.moved && +cell.dataset.i === from.i)) {
        render();
        return;
      }
      if (from.moved) render();
      choose(+cell.dataset.i);
    };
    get('again').onclick = () => {
      game.step = 0;
      game.done = false;
      load(slot);
    };
    get('hint').onclick = () => {
      if (race || waiting || game.done) return;
      const m = puzzle.moves[game.step];
      selected = legal(state).find((a) => uci(a) === m)[0];
      message(
        hint
          ? pretty(m)
          : !game.step && puzzle.tip && game.id >= 6
            ? puzzle.tip
            : 'Muovi il pezzo in ' + m.slice(0, 2) + '.',
      );
      hint++;
      render();
    };
    get('next').onclick = () => {
      if (states.every((g) => g.done)) return race ? api.finish(false) : api.home();
      let i = slot;
      do i = (i + 1) % list.length;
      while (states[i].done);
      load(i);
    };
    load(0);
  }
}
