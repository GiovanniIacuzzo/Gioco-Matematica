import './collection.css';
import { gameCatalog, type CatalogGameId } from '../../../../shared/catalog';
import {
  finalizeSharedSession,
  beginTeam,
  persistSharedSession,
  readSharedSession,
  saveSharedSession,
  syncArchived,
  hasSessionData,
} from '../../../../shared/session';
import { installRecovery, exportStation } from './recovery';
import { illustration } from './illustration';

const root = document.querySelector<HTMLElement>('#app')!;
const show = installRecovery();
const loaders = {
  'curve-architect': () => import('../../../../games/interpolation/web/main'),
  'marble-star-challenge': () => import('../../../../games/marble/web/main'),
  ruscello: () =>
    legacyTutorial()
      ? import('../../../../games/ruscello/web/main')
      : import('../../../../games/ruscello/web/hydro/main'),
} satisfies Record<CatalogGameId, () => Promise<unknown>>;
const practice = import.meta.env.VITE_MARBLE_ONLY === '1';
const visibleGames = gameCatalog.filter((g) => !practice || g.image === 'marble');
const params = new URL(location.href).searchParams;
const selected = visibleGames.find((g) => g.id === params.get('game'));
const current = readSharedSession();
function legacyTutorial() {
  const prior = current?.games.ruscello;
  return (
    prior?.scoringVersion === 'peak-retention-v1' &&
    prior.status === 'in-progress' &&
    !['explore', 'tournament'].includes(params.get('mode') ?? '')
  );
}
if (params.has('ripristino')) {
  showLobby();
  show();
} else if (selected && current?.state === 'active') {
  void loaders[selected.id]().catch(() => {
    showLobby();
    show();
  });
} else showLobby();
void syncArchived();
window.addEventListener('online', () => void syncArchived());
window.setInterval(() => void syncArchived(), 30000);

function showLobby() {
  root.innerHTML = `<main class="lobby">
 <header><div class="identity"><svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#223568"/><path d="M6 36 Q30 36 40 14" stroke="#7ee8db" fill="none" stroke-width="3"/><circle cx="14" cy="27" r="5" fill="#fff"/><path fill="#ffca4c" d="m27 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>Matematica in gioco</div>
 <button data-recover class="rescue">↻ &nbsp; Ripristina <kbd>⌥ ⇧ R</kbd></button></header>
 <section class="intro"><div class="station-tag">LABORATORIO DI ORIENTAMENTO</div><h1 id="heading"></h1><p id="intro-copy"></p></section>
 <div class="hub">
 <section id="game-cards" aria-label="Giochi disponibili"></section>
 <aside>
 <section id="welcome"><div class="station-tag">PRIMA DI PARTIRE</div><h2>La vostra squadra</h2>
 <form id="team-form"><label for="team-name">Nome squadra</label><input id="team-name" placeholder="Es. Team Gauss" maxlength="24" autocomplete="off" required>
 <button class="main-action">Inizia la sessione</button><small id="team-error" role="alert"></small></form></section>
 <section id="session-panel" hidden><div class="station-tag" id="session-state"></div><h2 id="lobby-team"></h2>
 <div class="total"><span>Punteggio sessione</span><strong id="session-total"></strong></div>
 <div id="breakdown"></div><p id="session-save" role="status"></p>
 <button id="change-team">Cambia squadra</button>
 <button id="finish-session">Concludi sessione</button>
 <button id="export-session">Esporta copia locale</button></section>
 <div class="helpbox"><h3>Come si gioca</h3><p>Scegliete una sfida, preparate il percorso e osservate il risultato. Potete riprovare per migliorare il punteggio.</p>
 <p>Il tutorial conta per la sessione. Esplora e Torneo hanno classifiche e record separati.</p></div>
 </aside></div>
 <footer><span>Risultati locali su questa postazione</span><span>Ripristino rapido · Alt + Maiusc + R</span></footer></main>`;
  const el = (id: string) => document.getElementById(id)!;
  const btn = (id: string) => el(id) as HTMLButtonElement;
  const input = el('team-name') as HTMLInputElement;
  function render() {
    const s = readSharedSession(),
      done = s?.state === 'completed';
    el('heading').textContent = done
      ? 'Sessione conclusa'
      : s
        ? 'Scegliete la prossima sfida'
        : 'Quale sfida scegliete?';
    el('intro-copy').textContent = done
      ? 'Il punteggio è definitivo. La postazione è pronta per una nuova squadra.'
      : s
        ? 'Potete tornare qui in qualsiasi momento per cambiare attività.'
        : 'Disegnate una pista o guidate l’acqua verso i bacini.';
    el('welcome').hidden = !!s;
    el('session-panel').hidden = !s;
    el('lobby-team').textContent = s?.teamName ?? '';
    if (!s && hasSessionData()) {
      el('team-error').textContent = 'Sessione illeggibile. Usa Ripristina per archiviarla.';
    }
    if (s) {
      el('session-state').textContent = done ? 'SESSIONE CONCLUSA' : 'SQUADRA IN GIOCO';
      el('session-total').textContent = s.total + ' / ' + (practice ? 300 : s.maximum);
      el('session-save').textContent =
        s.saveState === 'saved'
          ? 'Salvata in ' + (practice ? 'results/practice/' : 'results/')
          : 'Salvata nel browser · invio in attesa';
      btn('finish-session').hidden = done;
      btn('change-team').textContent = done ? 'Nuova squadra →' : 'Cambia squadra';
      btn('change-team').classList.toggle('main-action', done);
      el('breakdown').replaceChildren(
        ...visibleGames
          .filter((g) => s.games[g.id])
          .map((g) => {
            const row = document.createElement('p'),
              scores = s.games[g.id].levelScores;
            row.textContent =
              (g.image === 'marble'
                ? 'Marble'
                : g.image === 'curve'
                  ? 'Curve Architect'
                  : 'Hydro Challenge') +
              ' · ' +
              scores.map((v) => v ?? '—').join('   /   ');
            return row;
          }),
      );
    }
    const cards = visibleGames.map((g) => {
      const p = s?.games[g.id],
        completed = p?.status === 'completed';
      const card = document.createElement('article');
      card.className = 'game-card ' + g.image;
      card.innerHTML =
        illustration(g.image !== 'stream', g.image === 'curve') +
        `<div class="card-copy"><div class="station-tag">${g.image === 'curve' ? 'INTERPOLAZIONE E OTTIMIZZAZIONE' : g.image === 'marble' ? 'FUNZIONI E TRAIETTORIE' : 'FLUSSI E GEOMETRIA'}</div><h2>${g.title}</h2><p>${g.description}</p><div class="tags"><span>3 livelli guidati</span><span>30 sfide</span><span>Torneo</span></div><div class="actions"></div></div>`;
      const actions = card.querySelector('.actions')!;
      if (done) {
        actions.textContent =
          !p || p.status === 'not-started' ? 'Non giocato' : 'Risultato · ' + p.total + ' / 300';
      } else {
        const link = (text: string, mode: string) => {
          const button = document.createElement('button');
          button.textContent = text;
          if (!actions.childElementCount) button.className = 'main-action';
          button.disabled = !s;
          button.onclick = () => location.assign('?game=' + g.id + '&mode=' + mode);
          actions.append(button);
        };
        link(
          completed
            ? 'Esplora le sfide →'
            : p?.status === 'in-progress'
              ? 'Riprendi gioco →'
              : s
                ? 'Tutorial →'
                : 'Apri gioco →',
          completed ? 'explore' : 'classic',
        );
        if (s) {
          if (!completed) link('Esplora', 'explore');
          link('Torneo', 'tournament');
        }
      }
      return card;
    });
    el('game-cards').replaceChildren(...cards);
  }
  el('team-form').onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name || [...name].length > 24) {
      el('team-error').textContent = 'Inserisci un nome da 1 a 24 caratteri.';
      return;
    }
    try {
      beginTeam(name);
      render();
      root.querySelector<HTMLButtonElement>('.game-card button')?.focus();
    } catch (err) {
      el('team-error').textContent = (err as Error).message;
    }
  };
  btn('export-session').onclick = exportStation;
  btn('change-team').onclick = () => show('change');
  btn('finish-session').onclick = () =>
    show('finish', () => {
      const s = readSharedSession();
      if (!s || s.state === 'completed') return;
      finalizeSharedSession(s);
      if (!saveSharedSession(s)) throw Error('Salvataggio non riuscito. Esporta la copia da Ripristina.');
      render();
      void persistSharedSession(s).then(render);
    });
  const retry = async () => {
    const s = readSharedSession();
    if (s?.saveState === 'pending' && (await persistSharedSession(s))) render();
  };
  window.addEventListener('online', retry);
  window.setInterval(retry, 8000);
  render();
}
