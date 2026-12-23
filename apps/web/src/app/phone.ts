import './phone.css';

const get = (id: string) => document.getElementById(id)!;
const btn = (id: string) => get(id) as HTMLButtonElement;
export function watchPhone() {
  const match = matchMedia(
    '(max-width:740px), (orientation:landscape) and (max-height:550px) and (max-width:1000px)',
  );
  let undo: (() => void) | undefined;
  function apply() {
    if (match.matches) {
      undo ??= mountPhone();
    } else if (undo) {
      undo();
      undo = undefined;
    }
  }
  match.addEventListener('change', apply);
  apply();
}

function mountPhone() {
  const app = document.querySelector<HTMLElement>('.marble-app')!;
  const marble = !!get('family'),
    hydro = !!get('tools');
  const canvas = get('marble-board') as HTMLCanvasElement;
  const abort = new AbortController(),
    options = { signal: abort.signal };
  const shell = document.createElement('div');
  shell.className = 'phone-game';
  shell.innerHTML = `
 <div class="p-head"><button id="p-menu" aria-label="Menu, obiettivo e guida"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button></div>
 <div class="p-field"><div class="p-crop"></div></div>
 <div class="p-tools">
 <button id="p-toggle" aria-controls="p-scroll"></button>
 <button id="p-zoom" aria-label="Ingrandisci il campo" aria-pressed="false">2×</button>
 <button id="p-pan" aria-pressed="false" hidden>Sposta</button>
 <button id="p-undo" aria-label="Annulla ultima modifica">↶</button>
 <button id="p-race">Gara</button></div>
 <div id="p-scroll"></div>
 <div class="p-base"><div class="p-actions"><button id="p-add" class="secondary">+ Curva</button></div></div>
 <dialog id="p-sheet" aria-label="Menu di gioco"><div class="p-sheethead"><button id="p-close">Chiudi ✕</button></div></dialog>
 <canvas id="p-lens" width="208" height="208" aria-hidden="true" hidden></canvas>`;
  app.append(shell);
  // Keep the original inputs, handlers and canvas. Return them to their exact positions on larger screens.
  const restore: Array<() => void> = [];
  function place(selector: string, parent: string, first = false) {
    const el = app.querySelector<HTMLElement>(selector)!,
      slot = document.createComment(selector);
    el.before(slot);
    const target = shell.querySelector(parent)!;
    if (first) target.prepend(el);
    else target.append(el);
    restore.push(() => slot.replaceWith(el));
    return el;
  }
  place('#back-menu', '.p-head', true);
  place('#level-title', '.p-head');
  place('.navrow', '.p-head');
  shell.querySelector('.p-head')!.append(get('p-menu'));
  place('.meter', '#p-scroll');
  shell.querySelector('.p-head')!.after(app.querySelector('.meter')!);
  const plot = place('.plot', '.p-crop');
  const editor = place('.editor', '#p-scroll');
  const math = place('#marble-math', '#p-scroll');
  place('#marble-status', '.p-base', true);
  for (const id of ['launch', 'pause', 'restart', 'complete-level']) place('#' + id, '.p-actions');
  for (const selector of ['.brand', '#group', '#level-subtitle', '.legend', 'nav', '#results', '.support'])
    place(selector, '#p-sheet');
  document.body.classList.add('phone-mode');
  const sheet = get('p-sheet') as HTMLDialogElement;
  sheet.prepend(sheet.querySelector('.p-sheethead')!);
  btn('p-menu').onclick = () => sheet.showModal();
  sheet.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element && e.target.closest('button')) sheet.close();
    },
    true,
  );
  const viewport = window.visualViewport;
  function resize() {
    const h = viewport && viewport.scale === 1 ? viewport.height : window.innerHeight;
    shell.style.setProperty('--screen-h', h + 'px');
    shell.classList.toggle('keyboard', h < window.innerHeight - 110);
    shell.classList.toggle('short', h < 675);
    if (viewport && viewport.scale === 1) shell.style.top = viewport.offsetTop + 'px';
    if (shell.classList.contains('keyboard') && editor.contains(document.activeElement))
      requestAnimationFrame(() => document.activeElement?.scrollIntoView({ block: 'nearest' }));
  }
  viewport?.addEventListener('resize', resize, options);
  viewport?.addEventListener('scroll', resize, options);
  window.addEventListener('resize', resize, options);
  resize();
  const scroller = get('p-scroll'),
    toggle = btn('p-toggle');
  const label = marble ? 'Pista' : hydro ? 'Canali' : 'Nodi';
  function fold(value: boolean) {
    scroller.dataset.hint = get('level-subtitle').textContent ?? '';
    shell.classList.toggle('folded', value);
    toggle.textContent = label;
    toggle.setAttribute('aria-expanded', String(!value));
  }
  toggle.onclick = () => fold(!shell.classList.contains('folded'));
  fold(false);
  const proxy = (id: string, target: string) => {
    btn(id).onclick = () => btn(target).click();
  };
  if (marble)
    btn('p-add').onclick = () => {
      const old = get('curve-list').firstElementChild;
      btn('add-curve').click();
      if (get('curve-list').firstElementChild === old) {
        fold(false);
        get('formula-status').scrollIntoView({ block: 'nearest' });
      }
    };
  proxy('p-undo', 'undo');
  proxy('p-race', 'results');
  const sync = () => {
    btn('p-undo').disabled = btn('undo').disabled || !!btn('undo').closest('fieldset:disabled');
    btn('p-race').hidden = get('results').hidden;
    btn('p-race').textContent = get('tournament').classList.contains('active') ? 'Gara' : 'Record';
    btn('p-add').hidden = !marble || !math.hidden || !get('complete-level').hidden;
    if (marble) {
      btn('p-add').disabled = btn('add-curve').disabled;
      btn('p-add').textContent = get('add-curve').textContent?.includes('Salva') ? 'Salva' : '+ Curva';
    }
    shell.classList.toggle('playing', !get('complete-level').hidden || !btn('pause').disabled);
    shell.classList.toggle('review', !math.hidden);
  };
  const observer = new MutationObserver((changes) => {
    sync();
    if (changes.some((x) => x.target === math || x.target === get('level-title'))) {
      fold(false);
      scroller.scrollTop = 0;
      if (changes.some((x) => x.target === get('level-title'))) zoom(false);
    }
  });
  for (const id of [
    'undo',
    'results',
    'tournament',
    'pause',
    'complete-level',
    'marble-math',
    'level-title',
    ...(marble ? ['add-curve'] : []),
    ...(hydro ? ['tools'] : []),
  ]) {
    observer.observe(get(id), {
      attributes: true,
      childList: true,
      attributeFilter: ['hidden', 'disabled', 'class'],
    });
  }
  sync();
  const crop = shell.querySelector<HTMLElement>('.p-crop')!;
  const zoomBtn = btn('p-zoom'),
    pan = btn('p-pan');
  let enlarged = false,
    moving = false,
    drag: { id: number; x: number; y: number } | undefined;
  function move(value: boolean) {
    moving = value;
    pan.setAttribute('aria-pressed', String(value));
    pan.textContent = value ? 'Modifica' : 'Sposta';
    crop.classList.toggle('panning', value);
    drag = undefined;
  }
  function zoom(value: boolean) {
    enlarged = value;
    move(false);
    pan.hidden = !value || marble;
    zoomBtn.textContent = value ? '1×' : '2×';
    zoomBtn.setAttribute('aria-pressed', String(value));
    zoomBtn.setAttribute('aria-label', value ? 'Mostra tutto il campo' : 'Ingrandisci il campo');
    plot.style.width = value ? '200%' : '100%';
    crop.scrollTo((crop.scrollWidth - crop.clientWidth) / 2, (crop.scrollHeight - crop.clientHeight) / 2);
    if (marble) move(value);
  }
  zoomBtn.onclick = () => zoom(!enlarged);
  pan.onclick = () => move(!moving);
  get('launch').addEventListener('click', () => zoom(false), options);
  const lens = get('p-lens') as HTMLCanvasElement;
  const pen = lens.getContext('2d')!;
  let pointer = -1;
  function magnify(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width,
      y = ((e.clientY - r.top) / r.height) * canvas.height;
    const span = (canvas.width / r.width) * 46;
    pen.fillStyle = '#f6f9ff';
    pen.fillRect(0, 0, 208, 208);
    pen.drawImage(canvas, x - span / 2, y - span / 2, span, span, 0, 0, 208, 208);
    pen.beginPath();
    pen.arc(104, 104, 10, 0, 2 * Math.PI);
    for (const [color, w] of [
      ['white', 7],
      ['#273894', 3],
    ] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = w;
      pen.stroke();
    }
    const frame = crop.getBoundingClientRect();
    lens.style.left = (e.clientX < frame.left + frame.width / 2 ? frame.right - 104 : frame.left + 6) + 'px';
    lens.style.top = frame.top + 6 + 'px';
    lens.hidden = false;
  }
  crop.addEventListener(
    'pointerdown',
    (e) => {
      if (moving) {
        e.preventDefault();
        e.stopPropagation();
        drag = { id: e.pointerId, x: e.clientX + crop.scrollLeft, y: e.clientY + crop.scrollTop };
        crop.setPointerCapture(e.pointerId);
        return;
      }
      if (pointer !== -1) {
        e.stopPropagation();
        return;
      }
      if (!marble && e.pointerType === 'touch') {
        pointer = e.pointerId;
      }
    },
    true,
  );
  crop.addEventListener(
    'pointermove',
    (e) => {
      if (moving) {
        e.stopPropagation();
        if (drag?.id === e.pointerId) crop.scrollTo(drag.x - e.clientX, drag.y - e.clientY);
      }
    },
    true,
  );
  for (const type of ['pointerdown', 'pointermove'] as const)
    crop.addEventListener(type, (e) => {
      if (pointer === e.pointerId && !moving) magnify(e);
    });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    window.addEventListener(
      type,
      (e) => {
        if (pointer === e.pointerId) {
          pointer = -1;
          lens.hidden = true;
        }
        if (drag?.id === e.pointerId) drag = undefined;
      },
      { ...options, capture: true },
    );
  return () => {
    abort.abort();
    observer.disconnect();
    sheet.close();
    plot.style.removeProperty('width');
    for (const fn of restore.reverse()) fn();
    shell.remove();
    document.body.classList.remove('phone-mode');
  };
}
