import { minimumShovelM, score, shovelRadiusM } from '../game/session';
import type { Level } from '../game/session';
import type { Preferences } from '../persistence/preferences';
import type { ResultArchive } from '../persistence/results';
import type { Snapshot } from '../simulation/protocol';

export function createView(root: HTMLElement, preferences: Preferences) {
  root.innerHTML = `
  <dialog id="player-dialog">
    <form id="player-form">
      <h2>Chi gioca?</h2>
      <label>Nickname <input id="nickname" autocomplete="nickname" required></label>
      <label><input id="remember" type="checkbox" checked> Ricordami su questo dispositivo</label>
      <p id="player-error" role="status"></p>
      <button>Entra nel ruscello</button>
    </form>
  </dialog>
  <main>
    <aside class="control-panel" aria-label="Comandi">
      <h1>Ruscello</h1>
      <p id="player-name"></p><button id="change-player" class="quiet">Cambia squadra</button>
      <p class="level-name" id="level-name"></p>
      <p id="status" role="status">Sto preparando il ruscello…</p>
      <p id="hint"></p>
      <div class="game-actions">
        <button id="open" disabled>Apri la diga</button>
        <button id="finish" disabled hidden>Termina gioco</button>
        <button id="restart" class="quiet" disabled>Ricomincia</button>
        <button id="previous" class="quiet" disabled>Livello precedente</button>
        <button id="next" hidden>Livello successivo</button>
      </div>
      <label class="shovel-control">Dimensione pala
        <input id="shovel-size" type="range" min="${minimumShovelM}" max="${shovelRadiusM}" step=".01" value="${shovelRadiusM}">
        <output id="shovel-value" for="shovel-size">32 cm</output>
      </label>
      <div class="score-card">
        <p id="objects">Oggetti 0 / 3</p>
        <label>Laghetto <progress id="pond" value="0" max="1"></progress></label>
        <p><span id="score-caption">Punteggio provvisorio</span> <strong id="score">0 / 100</strong></p>
        <p id="goal">Raggiungi la soglia del laghetto e raccogli i tre oggetti.</p>
      </div>
      <div class="audio-controls"><label>Volume <input id="volume" type="range" min="0" max="100" value="25"></label>
        <button id="mute" class="quiet" aria-pressed="false">Silenzia</button></div>
      <details class="score-card" id="local-results">
        <summary>Punteggi su questo dispositivo</summary>
        <p id="save-result" role="status"></p>
        <ul id="best-results"></ul>
        <button id="clear-results" class="quiet">Cancella risultati locali</button>
      </details>
      <p id="offline-notice" role="status" hidden></p>
    </aside>
    <div class="scene">
      <canvas tabindex="0" aria-label="Terreno scavabile. Usa le frecce per muovere la pala e spazio per scavare."></canvas>
    </div>
    <section id="reveal" hidden aria-labelledby="reveal-title">
      <h2 id="reveal-title">Dove va l’acqua?</h2>
      <p id="curiosity"></p>
      <details><summary>Approfondisci</summary><p id="formula"></p></details>
      <p id="measurements"></p>
      <p id="areas"></p>
      <p id="finish-summary"></p>
      <p id="screen-note" hidden>Gli ostacoli mobili sono contorni rigidi prescritti: cambia nel tempo la zona in cui vale l'impermeabilità relativa alla parete. Il modello del fluido resta Eulero 2D inviscido.</p>
      <section id="team-finale" hidden><h2>Gioco completato</h2><p id="team-summary"></p><p id="team-save-state" role="status"></p><button id="new-team">Nuova squadra</button></section>
      <section id="participation-finale" hidden><h2>Ruscello completato</h2><p id="participation-summary"></p><button id="return-to-games">Torna ai giochi</button></section>
    </section>
  </main>`;

  const get = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const button = (id: string) => get<HTMLButtonElement>(id);
  const input = (id: string) => get<HTMLInputElement>(id);
  const canvas = root.querySelector('canvas')!;
  const shovel = input('shovel-size');
  const volume = input('volume');
  const mute = button('mute');
  const open = button('open'), finish = button('finish'), restart = button('restart');
  const next = button('next'), previous = button('previous');
  const reveal = get('reveal');
  const dialog = get<HTMLDialogElement>('player-dialog');
  const form = get<HTMLFormElement>('player-form');
  const nickname = input('nickname');
  const remember = input('remember');
  const format = new Intl.NumberFormat('it', {maximumFractionDigits: 3});
  const updatePreferenceView = () => {
    shovel.value = String(preferences.radius);
    get<HTMLOutputElement>('shovel-value').value = `${Math.round(preferences.radius*100)} cm`;
    volume.value = String(Math.round(preferences.volume*100));
    mute.setAttribute('aria-pressed',String(preferences.muted));
    mute.textContent = preferences.muted ? 'Riattiva audio' : 'Silenzia';
  };
  updatePreferenceView();

  function synopsis(s: Snapshot, level: Level) {
    const {phase, collected, pond} = s;
    get('objects').textContent = `Oggetti ${collected.filter(Boolean).length} / 3`;
    get<HTMLProgressElement>('pond').value = Math.min(1,pond / level.target.areaM2);
    const message = {
      planning: 'Prepara la strada per l’acqua.',
      running: 'L’acqua ha preso il via.',
      won: 'Il castoro ha il suo laghetto!',
      lost: 'Il laghetto o la raccolta sono incompleti.',
    }[phase];
    if (get('status').textContent !== message) get('status').textContent = message;
    const hint = {
      planning: level.presentation.hint ?? 'Scava dalla diga, aggira la roccia e guida l’acqua al laghetto.',
      running: s.peakPond >= level.target.areaM2 ? 'Soglia d’acqua raggiunta. Puoi continuare a osservare.' : 'Puoi continuare a scavare mentre l’acqua scorre.',
      won: 'Hai raccolto la ghianda, la foglia e la pigna.',
      lost: 'Prova un altro canale passando per i tre oggetti.',
    }[phase];
    if (get('hint').textContent !== hint) get('hint').textContent = hint;
    const result = score(s.peakPond,level.target.areaM2,collected);
    get('score').textContent = `${result.total} / 100`;
    get('goal').textContent = `Soglia ${format.format(level.target.areaM2)} m² e tre oggetti. Fino a 70 punti per il massimo trattenuto e 10 per oggetto.`;
    const ended = phase === 'won' || phase === 'lost';
    reveal.hidden = !ended;
    for(const id of ['reveal-title','curiosity','measurements','areas','finish-summary','screen-note'])get(id).hidden=!ended;
    get('score-caption').textContent = ended ? 'Punteggio finale' : 'Punteggio provvisorio';
    if (!ended) return;
    get('finish-summary').textContent = `${s.completion === 'manual' ? 'Conclusione manuale' : 'Quiete persistente'}. Punteggio ${result.total}/100: acqua ${result.water}/70 sul massimo trattenuto, oggetti ${result.objects}/30. Velocità RMS finale ${format.format(s.speedRms)} m/s, massima ${format.format(s.speedMax)} m/s.`;
    const curiosities:Record<string,{title:string;text:(s:Snapshot)=>string;formula:string}>={
      'first-stream':{title:'Dove va l’acqua?',text:s=>`All’inizio il core rappresentava ${format.format(s.initialArea)} m² pesati dai marcatori. Alla fine: ${format.format(s.pond)} m² nel bacino e circa ${format.format(Math.max(0,s.markerArea-s.pond))} m² altrove; il massimo nel bacino è stato ${format.format(s.peakPond)} m². L’area visiva occupata dalle celle è una misura distinta.`,formula:'A iniziale ≈ A nel bacino + A altrove. L’area dei marcatori pesa ogni marcatore; le celle occupate sono un’approssimazione visiva a griglia.'},
      'stone-switchback':{title:'Come sceglie il percorso?',text:s=>`L’acqua non conosce il castoro: gravità accelera il fluido, la pressione corregge i flussi per imporre l’incomprimibilità e le rocce cambiano i confini. In questo tentativo sono stati raccolti ${s.collected.filter(Boolean).length} oggetti; divergenza massima all’ultimo passo ${s.divergence.toExponential(2)} s⁻¹.`,formula:'u* = u + Δt g; u = u* − Δt ∇q; ∇·u ≈ 0. q è la pressione divisa per densità. Modello inviscido: non include viscosità.'},
      'sliding-screen':{title:'Quando anche l’ambiente si muove',text:s=>`Tre paratie a traiettoria prescritta modificano nel tempo le facce impermeabili. La velocità relativa normale alla parete è nulla. Questa simulazione è durata ${format.format(s.time)} s e ha trattenuto ${format.format(s.peakPond)} m² al massimo.`,formula:'(u − u parete) · n = 0. Il modello del fluido resta Eulero inviscido; qui le paratie scorrono tangenzialmente e le facce MAC cambiano al passo Δt = 1/120 s.'},
    };
    const curiosity=curiosities[level.id]!;
    get('reveal-title').textContent=curiosity.title;
    get('curiosity').textContent=curiosity.text(s);
    get('formula').textContent=curiosity.formula;
    get('screen-note').hidden = !level.movingObstacles.length;
    const pressure = Number.isFinite(s.divergence)
      ? `Divergenza massima all’ultimo passo: ${s.divergence.toExponential(2)} s⁻¹.`
      : 'Il tentativo si è concluso prima del primo calcolo di pressione.';
    get('measurements').textContent = `In ${format.format(s.time)} s il laghetto ha raggiunto ${format.format(s.peakPond)} m² d’acqua. ${pressure}`;
    get('areas').textContent = `I marcatori rappresentano ${format.format(s.markerArea)} m² d’acqua. Le celle che li contengono coprono ${format.format(s.occupiedArea)} m². Più marcatori possono trovarsi nella stessa cella.`;
  }

  function standings(levels: Level[], archive: ResultArchive) {
    const entries = levels.map(level => {
      const row = document.createElement('li');
      const best = archive.best(level.id);
      row.textContent = `${level.presentation.title} · ${best ? best.total + '/100 · ' + best.nickname : '—'}`;
      return row;
    });
    get('best-results').replaceChildren(...entries);
  }

  function teamFinished(session: {teamName:string;levelScores:(number|null)[];total:number;saveState:string}, showLevelMath=true) {
    reveal.hidden=false;
    if(!showLevelMath) for(const id of ['reveal-title','curiosity','measurements','areas','finish-summary','screen-note'])get(id).hidden=true;
    const panel=get('team-finale');panel.hidden=false;
    get('team-summary').textContent=`${session.teamName} · Livello 1 ${session.levelScores[0]}/100 · Livello 2 ${session.levelScores[1]}/100 · Livello 3 ${session.levelScores[2]}/100 · Totale ${session.total}/300. Il percorso è concluso anche se non tutti gli obiettivi sono stati raggiunti.`;
    get('team-save-state').textContent=session.saveState==='saved'?'Salvato su questo computer.':'Salvataggio in attesa. La copia locale è conservata sul dispositivo.';
    button('new-team').hidden=false;
  }
  function teamSaveState(state:string, locallySaved:boolean) {
    get('save-result').textContent=state==='saved'?'Sessione salvata su questo computer.':
      locallySaved?'Salvataggio in attesa. Copia locale conservata; il servizio ritenterà.':'Salvataggio in attesa. Spazio locale non disponibile.';
    const final=get('team-finale');
    if(!final.hidden)get('team-save-state').textContent=state==='saved'?'Salvato su questo computer.':
      locallySaved?'Salvataggio in attesa; copia locale conservata.':'Salvataggio in attesa; copia locale non disponibile.';
  }

  return {get, button, canvas, shovel, volume, mute, open, finish, restart, next, previous,
    reveal, dialog, form, nickname, remember, updatePreferenceView, synopsis, standings, teamFinished, teamSaveState};
}
