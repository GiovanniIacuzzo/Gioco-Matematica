import '../ui/styles.css';
import { inspectInWorker } from '../simulation/client';
const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing application root');
root.innerHTML = `
  <header><a class="brand" href="./">ruscello<span>un piccolo mondo da far scorrere</span></a><span class="tag">BASE DI SVILUPPO · 0.0.1</span></header>
  <section class="intro"><p class="eyebrow">PRIMA IL PROGETTO. POI L’AVVENTURA.</p>
  <h1>Un percorso per l’acqua.<br>Una casa per il castoro.</h1>
  <p class="lead">La struttura è pronta. Il mondo di Ruscello prenderà forma un modulo alla volta.</p></section>
  <section class="cards" aria-label="Componenti del progetto">
    <article><span class="number">01 / SCIENZA</span><h2>Il movimento</h2><p>Nucleo C++ autonomo. Modello, discretizzazione e verifiche raccolti nello stesso progetto.</p><span class="pill">Solutore da implementare</span></article>
    <article><span class="number">02 / MONDO</span><h2>Il paesaggio</h2><p>Terreno, acqua e personaggi avranno una grafica 2D dedicata, separata dai calcoli.</p><span class="pill">Asset da realizzare</span></article>
    <article><span class="number">03 / GIOCO</span><h2>Il percorso</h2><p>Scava, apri la diga e accompagna l’acqua al laghetto. Regole e livelli sono predisposti.</p><span class="pill">Gameplay da implementare</span></article>
  </section>
  <section class="engine"><div><h2>Collegamento al nucleo C++</h2><p>Questo controllo verifica l’infrastruttura, senza avviare una simulazione.</p></div>
  <button id="inspect" type="button">Verifica collegamento C++ <span aria-hidden="true">↗</span></button>
  <p id="status" role="status" aria-live="polite">Repository preliminare: nessuna fisica o partita è attiva.</p></section>
  <footer>RUSCELLO <span>Matematica indipendente. Grafica libera di crescere.</span></footer>`;
const button = document.querySelector<HTMLButtonElement>('#inspect')!;
const status = document.querySelector<HTMLElement>('#status')!;
button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Verifica del modulo WebAssembly…';
  try {
    const url = new URL('wasm/ruscello.js', document.baseURI).href;
    const result = await inspectInWorker(url);
    status.textContent = result.type === 'error' ? result.message :
      `API C++ v${result.apiVersion} collegata. Solutore fisico: ${result.solverAvailable ? 'disponibile' : 'ancora da implementare'}.`;
  } catch (error) { status.textContent = error instanceof Error ? error.message : 'Errore di caricamento.'; }
  finally { button.disabled = false; }
});
