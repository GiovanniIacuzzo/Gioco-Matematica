import { white, square, check, legal, index, type Position, type Move } from './engine.ts';
import { piece } from './pieces.ts';
import type { Mark } from './match.ts';
export const names: Record<string, string> = {
  k: 're',
  q: 'donna',
  b: 'alfiere',
  r: 'torre',
  n: 'cavallo',
  p: 'pedone',
};
export const color = (side: boolean) => (side ? 'Bianco' : 'Nero');
export const pretty = (m: string) => m.slice(0, 2) + '→' + m.slice(2, 4) + (m[4] ? ' ' + names[m[4]] : '');
export const colors = ['#107750', '#da4038', '#255feb', '#edab13'];
export function createBoard(
  el: HTMLElement,
  dialog: HTMLDialogElement,
  move: (m: Move) => void,
  notify: (s: string) => void,
  mark: (a: number, b: number) => void,
) {
  let state: Position,
    light = true,
    selected = -1,
    pen = -1,
    locked = false;
  let drag: { i: number; x: number; y: number; own: boolean; draw: boolean; moved: boolean } | undefined;
  let marks: Mark[] = [];
  const transform = (i: number) => (light ? i : 63 - i);
  const cell = (i: number) => el.querySelector<HTMLElement>('[data-i="' + i + '"]')!;
  const coords = (i: number) =>
    [(transform(i) % 8) * 100 + 50, Math.floor(transform(i) / 8) * 100 + 50] as const;
  function arrows(extra?: Mark) {
    const overlay = document.getElementById('arrows')!;
    overlay.innerHTML = (extra ? [...marks, extra] : marks)
      .map(({ from, to, color: c }) => {
        const [x, y] = coords(from),
          [u, v] = coords(to),
          ink = colors[c];
        if (from === to)
          return `<circle cx="${x}" cy="${y}" r="41" fill="none" stroke="${ink}" stroke-width="10"/>`;
        const d = Math.hypot(u - x, v - y);
        return `<path fill="${ink}" transform="translate(${x} ${y}) rotate(${(Math.atan2(v - y, u - x) * 180) / Math.PI})" d="M0 -9H${d - 41}V-25L${d} 0 ${d - 41} 25V9H0Z"/>`;
      })
      .join('');
  }
  function select(i: number) {
    selected = i;
    el.querySelectorAll('.picked,.dot,.take').forEach((e) => e.classList.remove('picked', 'dot', 'take'));
    if (i < 0) return;
    cell(i).classList.add('picked');
    for (const [a, b] of legal(state))
      if (a === i) cell(b).classList.add(state.board[b] === '.' ? 'dot' : 'take');
  }
  function choose(i: number) {
    if (locked) return;
    const p = state.board[i]!;
    if (p !== '.' && white(p) === state.side) {
      select(i === selected ? -1 : i);
      return;
    }
    if (selected < 0) return;
    const moves = legal(state).filter((m) => m[0] === selected && m[1] === i);
    if (!moves.length) {
      notify('Mossa illegale. Scegli una casa segnata.');
      return;
    }
    if (moves.length === 1) return move(moves[0]!);
    const box = dialog.querySelector('div')!;
    box.innerHTML = moves
      .map(
        (m) =>
          '<button aria-label="' +
          names[m[2]!] +
          '">' +
          piece(state.side ? m[2]!.toUpperCase() : m[2]!) +
          '</button>',
      )
      .join('');
    box.querySelectorAll('button').forEach(
      (b, k) =>
        (b.onclick = () => {
          dialog.close();
          move(moves[k]!);
        }),
    );
    dialog.showModal();
  }
  const at = (e: PointerEvent) =>
    document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-i]');
  el.oncontextmenu = (e) => e.preventDefault();
  el.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-i]');
    if (e.detail === 0 && b && !locked) {
      const i = Number(b.dataset.i);
      if (pen >= 0) mark(i, i);
      else choose(i);
    }
  };
  el.onpointerdown = (e) => {
    const target = at(e);
    if (!target || !e.isPrimary || locked || ![0, 2].includes(e.button)) return;
    const i = Number(target.dataset.i),
      p = state.board[i]!;
    el.setPointerCapture(e.pointerId);
    drag = {
      i,
      x: e.clientX,
      y: e.clientY,
      own: p !== '.' && white(p) === state.side,
      draw: e.button === 2 || pen >= 0,
      moved: false,
    };
  };
  el.onpointermove = (e) => {
    const d = drag;
    if (!d || !e.isPrimary || locked) return;
    const x = e.clientX - d.x,
      y = e.clientY - d.y;
    if (Math.hypot(x, y) < 6 && !d.moved) return;
    if (d.draw) {
      const b = at(e);
      if (b) arrows({ from: d.i, to: Number(b.dataset.i), color: Math.max(pen, 0) });
    } else if (d.own) {
      if (!d.moved) select(d.i);
      const svg = cell(d.i).querySelector('svg')!;
      svg.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      svg.style.zIndex = '5';
    }
    d.moved = true;
  };
  function clear() {
    drag = undefined;
    el.querySelectorAll('svg[style]').forEach((s) => s.removeAttribute('style'));
    arrows();
  }
  el.onpointercancel = clear;
  el.onpointerup = (e) => {
    const d = drag;
    if (!d || !e.isPrimary) return;
    clear();
    const b = at(e);
    if (!b || locked) return;
    const i = Number(b.dataset.i);
    if (d.draw) mark(d.i, i);
    else if (!d.moved || d.i !== i) choose(i);
  };
  return {
    select,
    annotate(n: number) {
      pen = n;
      select(-1);
    },
    paint(list: Mark[]) {
      marks = list;
      arrows();
    },
    render(s: Position, side: boolean, last: string, list: Mark[], busy: boolean, animate = false) {
      const old = state;
      state = s;
      light = side;
      marks = list;
      locked = busy;
      selected = -1;
      drag = undefined;
      const danger = check(s) ? s.board.indexOf(s.side ? 'K' : 'k') : -1;
      const focus = (document.activeElement as HTMLElement)?.dataset.i;
      el.innerHTML = Array.from({ length: 64 }, (_, k) => {
        const i = transform(k),
          p = s.board[i]!,
          sq = square(i);
        const cls = [
          ((k % 8) + (k >> 3)) % 2 ? 'olive' : 'cream',
          last.includes(sq) ? 'last' : '',
          danger === i ? 'check' : '',
        ].join(' ');
        return `<button data-i="${i}" data-sq="${sq}" class="${cls}" aria-label="${sq} ${p === '.' ? 'vuota' : names[p.toLowerCase()] + ' ' + color(white(p))}">${k % 8 === 0 ? '<em>' + sq[1] + '</em>' : ''}${p === '.' ? '' : piece(p)}${k >= 56 ? '<sub>' + sq[0] + '</sub>' : ''}</button>`;
      }).join('');
      if (focus) cell(+focus)?.focus({ preventScroll: true });
      arrows();
      if (animate && old && last && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const a = index(last),
          b = index(last.slice(2)),
          dest = cell(b);
        const start = cell(a).getBoundingClientRect(),
          end = dest.getBoundingClientRect();
        const sprite = dest.querySelector('svg');
        if (sprite) {
          sprite.animate(
            [
              {
                transform: 'translate(' + (start.left - end.left) + 'px,' + (start.top - end.top) + 'px)',
                zIndex: 4,
              },
              { transform: 'translate(0,0)', zIndex: 4 },
            ],
            { duration: 225, easing: 'ease-out' },
          );
        }
        if (old.board[b] !== '.') {
          dest.insertAdjacentHTML('beforeend', piece(old.board[b]!));
          const ghost = dest.lastElementChild!;
          ghost.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.3)' }], 210).onfinish = () =>
            ghost.remove();
        }
      }
    },
  };
}
