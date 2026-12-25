import{k as n}from"./index-yII5OqJD.js";const a=t=>document.getElementById(t),d=t=>a(t);function o({title:t,editor:e}){document.body.classList.add("marble-page"),a("app").innerHTML=`
<main class="marble-app">
<header><button id="back-menu" title="Torna ai giochi" aria-label="Torna ai giochi">←</button>
<div class="brand"><svg viewBox="0 0 48 48" width="42" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#223568"/><path d="M6 36 Q30 36 40 14" stroke="#7ee8db" fill="none" stroke-width="3"/><circle cx="14" cy="27" r="5" fill="#fff"/><path fill="#ffca4c" d="m27 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg><div>${t}<small id="team-label"></small></div></div>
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
${e}
</section>
<section class="launchpad"><div class="row"><button id="launch" class="primary">▶ &nbsp; Lancia</button><button id="pause" disabled>Pausa</button><button id="restart">Riparti</button></div>
<p id="marble-status" role="status"></p><button id="complete-level" hidden>Concludi tentativo</button></section>
<button id="results" hidden>Classifica e risultati ↓</button>
</aside>
</div>
<dialog id="panel"><div class="row"><h2 id="panel-title"></h2><button id="close" aria-label="Chiudi">✕</button></div><div id="panel-body"></div></dialog>
</main>`}function l(t,e){return!e||t.points>e.points||t.points===e.points&&t.used<e.used}function r(t,e){if(!Array.isArray(e)||!e.every(i=>i&&typeof i.id=="string"&&typeof i.name=="string"&&i.name.length<=24&&typeof i.code=="string"&&i.code.length<=20&&n(i.minutes)&&Number.isFinite(i.points)&&i.points>=0&&i.points<=300&&Number.isInteger(i.used)&&i.used>=0))throw Error("Classifica non valida");return Array.from(new Map([...e,...t].map(i=>[i.id,i])).values())}export{a as $,r as a,l as b,d as i,o as m};
