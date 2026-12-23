export const groups = ['Rampe', 'Raccordi', 'Parabole', 'Onde', 'Varchi e molle', 'Doppia pista'];
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const button = (id: string) => $<HTMLButtonElement>(id);
export const input = (id: string) => $<HTMLInputElement>(id);
export const fields = {
  m: ['Pendenza', -2, 2, 0.05],
  q: ['Quota', -5, 14, 0.1],
  a: ['Apertura', -0.6, 0.6, 0.01],
  h: ['Centro', 0, 10, 0.1],
  k: ['Altezza', 0, 10, 0.1],
  A: ['Ampiezza', -3, 3, 0.1],
  w: ['Frequenza', 0.1, 3, 0.1],
  p: ['Fase', -6.3, 6.3, 0.05],
} as const;
export type Param = keyof typeof fields;
export const keys = Object.keys(fields) as Param[];
export function mount() {
  document.body.classList.add('marble-page');
  $('app').innerHTML = `
<main class="marble-app">
<header><button id="back-menu" title="Torna ai giochi" aria-label="Torna ai giochi">←</button>
<div class="brand"><svg viewBox="0 0 48 48" width="42" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#223568"/><path d="M6 36 Q30 36 40 14" stroke="#7ee8db" fill="none" stroke-width="3"/><circle cx="14" cy="27" r="5" fill="#fff"/><path fill="#ffca4c" d="m27 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg><div>Marble Star Challenge<small id="team-label"></small></div></div>
<nav aria-label="Modalità"><button id="classic">Tutorial</button><button id="explore">Esplora · 30</button><button id="tournament">Torneo</button></nav>
<div class="support"><button id="help">Guida</button><button data-recover title="Ripristina · Alt + Maiusc + R" aria-label="Ripristina postazione">↻ <span>Ripristina</span></button></div></header>
<div class="stage">
<section class="workspace">
<div class="levelhead"><div><b id="group"></b><h1 id="level-title"></h1></div>
<div class="navrow"><button id="prev-level" aria-label="Livello precedente">‹</button><strong id="level-label"></strong><button id="next-level" aria-label="Livello successivo">›</button></div></div>
<p id="level-subtitle"></p>
<div class="plot"><canvas id="marble-board" aria-label="Piano cartesiano, stelle e rampe" tabindex="0"></canvas>
<div id="coords">x · — &nbsp; y · —</div></div>
<div class="legend"><span id="legend"></span><label><input id="trace" type="checkbox" checked> Scia</label></div>
</section>
<aside>
<div class="meter"><div><b id="score-line"></b><div id="progress"></div></div><strong id="timer"></strong></div>
<div id="marble-math" hidden><h2 id="math-title"></h2><p id="math-text"></p><details><summary>Perché funziona?</summary><p id="math-detail"></p></details>
<section id="marble-game-finale" hidden><h2>Traguardo</h2><p id="marble-game-summary"></p></section>
<div class="row"><button id="retry">Riprova</button><button id="continue" class="primary">Continua →</button></div></div>
<section class="editor">
<div class="row"><h2>Costruisci la pista</h2><button id="hint">Suggerimento</button></div>
<p id="tip" hidden></p>
<label>Tipo di curva<select id="family"><option value="line">Retta</option><option value="parabola">Parabola</option><option value="sine">Sinusoide</option><option value="formula">Formula libera</option></select></label>
<label class="formula">y = <input id="formula" autocomplete="off" spellcheck="false" aria-label="Formula"></label>
<div id="sliders">${keys
    .map((key) => {
      const [label, min, max, step] = fields[key];
      return `<div id="param-${key}"><label for="num-${key}">${key} · ${label}</label><input id="slide-${key}" aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}"><input type="number" step="${step}" id="num-${key}" data-param="${key}"></div>`;
    })
    .join('')}</div>
<div class="row bounds"><label>Da x<input type="number" min="0" max="10" step=".1" id="from"></label><label>A x<input type="number" min="0" max="10" step=".1" id="to"></label></div>
<p id="formula-status" role="status"></p>
<div class="row"><button class="secondary" id="add-curve">+ Aggiungi curva</button><button id="clear-curves">Svuota</button></div>
<div class="row"><b id="curve-count"></b><button id="undo">Annulla</button></div><ol id="curve-list"></ol>
</section>
<section class="launchpad"><div class="row"><button id="launch" class="primary">▶ &nbsp; Lancia</button><button id="pause" disabled>Pausa</button><button id="restart">Riparti</button></div>
<p id="marble-status" role="status"></p><button id="complete-level" hidden>Concludi tentativo</button></section>
<button id="results" hidden>Classifica e risultati ↓</button>
</aside>
</div>
<dialog id="panel"><div class="row"><h2 id="panel-title"></h2><button id="close" aria-label="Chiudi">✕</button></div><div id="panel-body"></div></dialog>
</main>`;
}
