import { button, $, input, keys, type Param, fields } from './view.ts';
import { compileFormula, joinNearbyCurveEndpoints, sampleCurve, type Curve } from './functions.ts';
import type { Mission } from './mission.ts';
const templates: Record<string, string> = {
  line: 'm*x + q',
  parabola: 'a*(x-h)^2 + k',
  sine: 'A*sin(w*x + p) + k',
};
type Draft = { family: string; formula: string; from: number; to: number; params: Record<Param, number> };
export function editor(level: () => Mission, refresh: () => void) {
  const family = $<HTMLSelectElement>('family'),
    formula = input('formula'),
    status = $('formula-status');
  const num = (k: Param) => input('num-' + k);
  let drafts: Draft[] = [],
    undo: Draft[][] = [],
    curves: Curve[] = [],
    preview: Curve | undefined,
    editing = -1,
    locked = false;
  function read(): Draft {
    const params = Object.fromEntries(keys.map((k) => [k, num(k).valueAsNumber])) as Draft['params'];
    return {
      family: family.value,
      formula: formula.value,
      from: input('from').valueAsNumber,
      to: input('to').valueAsNumber,
      params,
    };
  }
  function build(d: Draft) {
    if (d.from < 0 || d.to > 10) throw Error('Scegli un intervallo fra 0 e 10.');
    return sampleCurve('surface', compileFormula(d.formula, d.params), d.from, d.to);
  }
  function update() {
    const d = read();
    formula.disabled = locked || d.family !== 'formula';
    for (const k of keys) {
      $('param-' + k).hidden = !new RegExp('\\b' + k + '\\b').test(d.formula);
      input('slide-' + k).value = String(d.params[k]);
      const [label, min, max] = fields[k];
      input('slide-' + k).title = label + ' · ' + min + ' … ' + max;
    }
    try {
      preview = build(d);
      status.textContent = 'Il tratteggio è un’anteprima. Conferma la curva per usarla.';
    } catch (e) {
      preview = undefined;
      status.textContent = (e as Error).message;
    }
    refresh();
  }
  function load(d: Draft) {
    family.value = d.family;
    formula.value = d.formula;
    for (const k of keys) num(k).value = String(d.params[k]);
    input('from').value = String(d.from);
    input('to').value = String(d.to);
    update();
  }
  function render() {
    button('add-curve').textContent = editing < 0 ? '+ Aggiungi curva' : 'Salva modifica';
    button('undo').textContent = editing < 0 ? 'Annulla' : 'Esci dalla modifica';
    button('undo').disabled = locked || (!undo.length && editing < 0);
    $('curve-count').textContent = 'Superfici ' + curves.length + ' / ' + level().maxCurves;
    $('curve-list').replaceChildren(
      ...drafts.map((d, i) => {
        const li = document.createElement('li'),
          text = document.createElement('span');
        text.textContent =
          d.formula.replace(/\b[mqahkAwp]\b/g, (key) => '(' + d.params[key as Param] + ')') +
          '  [' +
          d.from +
          ', ' +
          d.to +
          ']';
        li.append(text);
        for (const action of ['Modifica', 'Rimuovi']) {
          const b = document.createElement('button');
          b.textContent = action;
          b.disabled = locked;
          b.onclick = () => {
            if (action === 'Modifica') {
              editing = i;
              load(d);
              render();
            } else apply(drafts.filter((_, k) => i !== k));
          };
          li.append(b);
        }
        return li;
      }),
    );
  }
  function apply(next: Draft[], remember = true) {
    const connected = joinNearbyCurveEndpoints(next.map(build));
    for (const [x, y] of [level().start, ...(level().second ? [level().second!] : [])]) {
      for (const c of connected)
        for (const [a, b, u, v] of c.segments) {
          const dx = u - a,
            dy = v - b,
            t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)));
          if (Math.hypot(x - a - t * dx, y - b - t * dy) < 0.32) {
            status.textContent = 'La curva passa troppo vicino alla partenza.';
            return;
          }
        }
    }
    if (remember) {
      undo.push(drafts);
      if (undo.length > 24) undo.shift();
    }
    drafts = next;
    curves = connected;
    editing = -1;
    preview = undefined;
    render();
    refresh();
    status.textContent = curves.length
      ? 'Pista confermata. Puoi lanciare o modificare le curve.'
      : 'Modifica i parametri e aggiungi una curva.';
  }
  family.onchange = () => {
    formula.value = templates[family.value] ?? formula.value;
    update();
  };
  for (const k of keys) {
    num(k).oninput = update;
    input('slide-' + k).oninput = () => {
      num(k).value = input('slide-' + k).value;
      update();
    };
  }
  for (const id of ['from', 'to', 'formula']) input(id).oninput = update;
  button('clear-curves').onclick = () => apply([]);
  button('undo').onclick = () => {
    if (editing >= 0) {
      editing = -1;
      preview = undefined;
      render();
      refresh();
    } else if (undo.length) apply(undo.pop()!, false);
  };
  button('add-curve').onclick = () => {
    update();
    if (!preview) return;
    if (editing < 0 && curves.length >= level().maxCurves) {
      status.textContent = 'Limite raggiunto. Modifica una delle curve già presenti.';
      return;
    }
    const next = drafts.slice();
    next[editing < 0 ? next.length : editing] = read();
    apply(next);
  };
  return {
    get curves() {
      return curves;
    },
    get preview() {
      return preview;
    },
    get drafts() {
      return drafts;
    },
    snapshot() {
      return structuredClone({ drafts, current: read(), editing });
    },
    resume(saved: { drafts: Draft[]; current: Draft; editing: number }) {
      apply(saved.drafts, false);
      editing = saved.editing;
      load(saved.current);
      render();
    },
    lock(flag: boolean) {
      locked = flag;
      for (const el of document.querySelectorAll<HTMLInputElement>(
        '.editor input,.editor select,.editor button',
      ))
        el.disabled = flag;
      formula.disabled = flag || family.value !== 'formula';
      render();
    },
    reset(index: number, tutorial: boolean) {
      drafts = [];
      curves = [];
      editing = -1;
      undo = [];
      render();
      const g = level().group;
      const type = tutorial
        ? index === 1
          ? 'parabola'
          : 'line'
        : g === 2
          ? 'parabola'
          : g === 3
            ? 'sine'
            : 'line';
      load({
        family: type,
        formula: templates[type]!,
        from: tutorial ? 1 : 0,
        to: tutorial ? (index === 2 ? 9.5 : 9) : 10,
        params: {
          m: tutorial ? -0.5 : 0,
          q: tutorial ? (index === 2 ? 7.8 : 7.5) : 5,
          a: 0.1,
          h: 5,
          k: tutorial ? 6 : 5,
          A: 1,
          w: 1,
          p: 0,
        },
      });
    },
  };
}
