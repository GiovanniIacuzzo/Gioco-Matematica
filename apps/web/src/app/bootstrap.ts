import './arena.css';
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
import { scene, medal, animateScene } from './scenes';
import { monitor, exportTeam, exportScores, saveLabel } from './station';
import { report, grade, printable } from '../../../../shared/score';
import { restoreResult, type SharedSession } from '../../../../shared/session';
monitor();
history.scrollRestoration = 'manual';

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
// A complete session created by earlier builds may still be marked active.
if (current?.state === 'active' && report(current, practice).complete) {
  finalizeSharedSession(current);
  saveSharedSession(current);
}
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

let saving = false;
async function retry() {
  const s = readSharedSession();
  if (!s || s.saveState === 'saved' || saving) return;
  saving = true;
  try {
    await persistSharedSession(s);
  } finally {
    saving = false;
  }
}
if (!selected || current?.state !== 'active') {
  window.addEventListener('online', retry);
  window.setInterval(retry, 8000);
  void retry();
}
function showLobby() {
  const active = readSharedSession();
  document.body.classList.remove('marble-page');
  root.innerHTML = `<main class="arena">
 <header><button class="logo" id="home"><svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#223568"/><path d="M6 36 Q30 36 40 14" stroke="#7ee8db" fill="none" stroke-width="3"/><circle cx="14" cy="27" r="5" fill="#fff"/><path fill="#ffca4c" d="m27 6 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></svg>Matematica in gioco</button>
 <button id="guide">Come si gioca</button><button data-recover class="rescue">↻ Ripristina</button></header>
 <section id="screen"></section>
 <footer><span>Laboratorio di matematica</span><button id="manage">Gestisci postazione</button></footer>
 <dialog id="admin" aria-labelledby="admin-title"><h2 id="admin-title">Postazione</h2>
 <p>I risultati comprendono le squadre salvate in questo browser. Il CSV riporta anche le sessioni parziali.</p>
 <button id="csv">Esporta punteggi · CSV</button><button id="export-session">Esporta archivio del browser · JSON</button>
 <button id="restore">Apri una sessione · JSON</button><input id="upload" type="file" accept=".json" hidden>
 <p id="help-restore">Seleziona il JSON di una squadra da Scarica risultato o dalla cartella results. L’archivio completo è solo per consultazione. Il servizio verifica il file prima di riaprirlo.</p>
 <p id="file-error" role="alert"></p><button id="dismiss" class="cta">Chiudi</button></dialog></main>`;
  const $ = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const screen = $('screen');
  screen.setAttribute('aria-live', 'polite');
  const text = (id: string, value: string) => {
    $(id).textContent = value;
  };
  const go = (id: CatalogGameId, mode: string) => location.assign('?game=' + id + '&mode=' + mode);
  const modal = document.querySelector<HTMLDialogElement>('#admin')!;
  $('manage').onclick = () => modal.showModal();
  $('dismiss').onclick = () => modal.close();
  $('export-session').onclick = exportStation;
  $('csv').onclick = exportScores;
  $('restore').disabled = hasSessionData();
  if (hasSessionData())
    text('help-restore', 'Per aprire un file, archivia prima la squadra corrente con Cambia squadra.');
  $('restore').onclick = () => $('upload').click();
  $('upload').onchange = async (e) => {
    const input = e.target as HTMLInputElement,
      file = input.files?.[0];
    if (!file) return;
    $('restore').disabled = true;
    try {
      await restoreResult(await file.text());
      location.replace('./');
    } catch (err) {
      text('file-error', (err as Error).message);
      input.value = '';
      $('restore').disabled = false;
    }
  };
  const scenes = [
    [
      'Funzioni',
      'Marble Star Challenge',
      'Disegna una rampa e lancia la pallina.',
      'Scegli una retta e cambia la pendenza. Guarda dove passa la pallina, poi correggi la pista per prendere le stelle.',
      'Disegna la traiettoria',
    ],
    [
      'Interpolazione',
      'Curve Architect',
      'Sposta i punti per modellare la pista.',
      'Tocca il piano per aggiungere i punti blu. La curva li collega da sola. Raccogli le stelle e raggiungi il portale con meno punti possibili.',
      'Collega i punti',
    ],
    [
      'Flussi e proporzioni',
      'Hydro Challenge',
      'Distribuisci 100 litri senza sprechi.',
      'Scava un canale nella terra e apri la diga. Controlla i litri nei bacini, evita le zone rosse e risparmia sullo scavo.',
      'Guida l’acqua',
    ],
  ];
  const count = active ? report(active, practice).count : visibleGames.length * 3;
  function display(html: string) {
    screen.innerHTML = html;
    screen.classList.remove('enter');
    void screen.offsetWidth;
    screen.classList.add('enter');
    document.title = screen.querySelector('h1')!.textContent + ' · Matematica in gioco';
    window.scrollTo(0, 0);
  }
  function welcome() {
    display(`<div class="welcome"><div class="copy">
 <div class="eyebrow"><i></i> Orientamento · Sfida a squadre</div>
 <h1>La matematica<br><em>si gioca.</em></h1>
 <p>${practice ? 'Allenatevi con Marble Star Challenge.' : 'Tre giochi, nove prove, un solo punteggio.'} Scegliete un nome e provate a raggiungere <strong>100 punti</strong>.</p>
 <form id="team-form"><label for="team-name">Nome della squadra</label>
 <div class="input"><input id="team-name" maxlength="24" autocomplete="off" placeholder="Es. I Fuori Asse" required><button class="cta">Inizia →</button></div>
 <button type="button" class="suggest" id="suggest">⤨ &nbsp; Suggerisci un nome</button>
 <p id="team-error" role="alert"></p></form></div>
 <section class="demo"><div id="cover"></div><div class="demo-buttons"></div></section></div>`);
    const name = document.querySelector<HTMLInputElement>('#team-name')!;
    const suggestions = [
      'I Fuori Asse',
      'Le Parabole',
      'Radici Ribelli',
      'La Banda del Pi Greco',
      'I Numeri Primi',
      'Onde Anomale',
      'Punti di Svolta',
      'Gli Incogniti',
    ];
    let j = Math.floor(Math.random() * suggestions.length);
    $('suggest').onclick = () => {
      name.value = suggestions[j++ % suggestions.length]!;
      name.focus();
      name.select();
    };
    if (hasSessionData()) {
      text('team-error', 'La sessione non è leggibile. Apri Ripristina per conservarne una copia.');
      name.disabled = true;
    }
    $('team-form').onsubmit = (e) => {
      e.preventDefault();
      try {
        const team = beginTeam(name.value);
        void persistSharedSession(team);
        showLobby();
        document.getElementById('guide')!.click();
      } catch (err) {
        text('team-error', (err as Error).message);
      }
    };
    const draw = (i: number) => {
      $('cover').innerHTML =
        scene(i, true) +
        '<div class="caption"><small>0' +
        (i + 1) +
        ' / 0' +
        visibleGames.length +
        '</small><h2>' +
        scenes[i]![4] +
        '</h2><p>' +
        scenes[i]![1] +
        '</p></div>';
      animateScene($('cover'));
      document
        .querySelectorAll('.demo-buttons button')
        .forEach((el, k) => el.setAttribute('aria-pressed', String(i === k)));
    };
    visibleGames.forEach((g, i) => {
      const b = document.createElement('button');
      b.textContent = ['Marble', 'Curve', 'Hydro'][i]!;
      b.title = g.title;
      b.onclick = () => draw(i);
      document.querySelector('.demo-buttons')!.append(b);
    });
    draw(0);
  }
  function guide(i = 0) {
    display(`<div class="brief"><div class="eyebrow">Prima di giocare</div><h1>${practice ? 'Scopri Marble' : 'Tre giochi, una squadra.'}</h1>
 <p>Ogni tutorial ha tre prove. Il voto è la media delle ${count} prove, su 100. Esplora e Torneo sono facoltativi e non cambiano il voto.</p>
 <div class="tabs"></div>
 <div class="feature"><div id="sample">${scene(i, true)}</div><div class="feature-copy"><small>0${i + 1} &nbsp; / &nbsp; ${scenes[i]![0]}</small><h2>${scenes[i]![1]}</h2><p>${scenes[i]![3]}</p>
 <button id="forward">${i === visibleGames.length - 1 ? 'Rivedi dall’inizio ↺' : 'Prossimo gioco →'}</button></div></div>
 <button id="enter" class="cta">${active ? (active.state === 'completed' ? 'Torna al risultato' : 'Scegli il gioco') : 'Crea la squadra'} →</button></div>`);
    visibleGames.forEach((g, k) => {
      const b = document.createElement('button');
      b.textContent = g.title;
      b.setAttribute('aria-pressed', String(k === i));
      b.onclick = () => guide(k);
      document.querySelector('.tabs')!.append(b);
    });
    $('forward').onclick = () => guide((i + 1) % visibleGames.length);
    $('enter').onclick = start;
    animateScene($('sample'));
  }
  function dashboard(s: SharedSession) {
    const r = report(s, practice),
      done = s.state === 'completed';
    const next = r.games.findIndex((g) => g.played < 3);
    display(`<div class="dashboard">
 <section class="summary ${done ? 'finished' : ''}">${done ? medal() : ''}
 <div class="team"><small>${done ? (r.complete ? 'Percorso completato' : 'Sessione parziale') : 'Squadra in gioco'}</small><h1 id="lobby-team"></h1>
 <p>${r.played} prove su ${r.count} · ${done ? (r.complete ? 'Tutte le prove concluse' : 'Le prove mancanti valgono zero') : 'Ogni prova conta allo stesso modo'}</p>
 <div class="steps">${r.games.flatMap((g) => s.games[g.id].levelScores.map((v) => '<span class="' + (v === null ? '' : 'hit') + '"></span>')).join('')}</div></div>
 <div class="grade"><small>${done ? 'Punteggio finale' : 'Punteggio squadra'}</small><strong id="session-total">${printable(r.score100)} <span>/ 100</span></strong></div></section>
 <div class="statusline"><span id="session-save" role="status" data-state="${s.saveState}">${saveLabel(s)}</span><button id="save-now">Sincronizza</button><button id="download">Scarica risultato</button></div>
 <div class="row-title"><h2>${done ? 'I vostri risultati' : r.played ? 'Continuate la sfida' : 'Scegliete da dove iniziare'}</h2><button id="rules">Come si calcola?</button></div>
 <div id="game-cards"></div><div class="bottom"><button id="change-team" class="${done ? 'cta' : ''}">${done ? 'Nuova squadra →' : 'Cambia squadra'}</button>
 ${done ? '' : '<button id="finish-session">Concludi sessione</button>'}</div></div>`);
    text('lobby-team', s.teamName);
    $('save-now').hidden = s.saveState === 'saved';
    $('save-now').onclick = () => void retry();
    $('download').onclick = () => exportTeam(readSharedSession() ?? s);
    $('rules').onclick = () => {
      const rule = document.createElement('dialog');
      rule.className = 'rules';
      rule.innerHTML =
        '<h2>Il voto di squadra</h2><p>Ogni prova del tutorial vale fino a 100 punti. Per ciascuna teniamo il miglior tentativo fino alla chiusura di quel tutorial.</p><p>Avete ottenuto <strong>' +
        r.games.reduce((a, g) => a + g.raw, 0) +
        ' punti divisi per ' +
        r.count +
        ' prove = ' +
        printable(r.score100) +
        '/100</strong>. Arrotondiamo alla prima cifra decimale. Le prove ancora vuote valgono zero.</p><p>Esplora e Torneo sono separati. Al termine di tutte le prove il risultato diventa definitivo.</p><form method="dialog"><button class="cta">Capito</button></form>';
      screen.append(rule);
      rule.onclose = () => rule.remove();
      rule.showModal();
    };
    visibleGames.forEach((g, i) => {
      const p = s.games[g.id];
      if (!p) return;
      const played = p.levelScores.filter((x) => x !== null).length,
        complete = played === 3;
      const card = document.createElement('article');
      card.className = 'game-card ' + g.image;
      card.innerHTML =
        '<div class="picture">' +
        scene(i) +
        '</div><div class="card-copy"><small>' +
        scenes[i]![0] +
        '</small><h3>' +
        g.title +
        '</h3><p>' +
        scenes[i]![2] +
        '</p><div class="mini"><strong>' +
        grade(p.total) +
        '</strong><span>' +
        played +
        ' / 3 prove</span></div><div class="slots">' +
        p.levelScores.map((v, k) => '<span>Prova ' + (k + 1) + ' <b>' + (v ?? '—') + '</b></span>').join('') +
        '</div><div class="actions"></div></div>';
      const actions = card.querySelector('.actions')!;
      function link(label: string, mode: string, primary = false) {
        const b = document.createElement('button');
        b.textContent = label;
        b.className = primary ? 'cta' : '';
        b.onclick = () => go(g.id, mode);
        actions.append(b);
      }
      if (!done) {
        if (!complete)
          link(
            p.status === 'in-progress'
              ? 'Riprendi tutorial →'
              : next === i
                ? 'Inizia il tutorial →'
                : 'Tutorial →',
            'classic',
            true,
          );
        else actions.insertAdjacentHTML('beforeend', '<b class="check">✓ Tutorial completato</b>');
        link('Esplora', 'explore');
        link('Torneo', 'tournament');
      }
      $('game-cards').append(card);
      animateScene(card);
    });
    $('change-team').onclick = () => show('change');
    if (!done)
      $('finish-session').onclick = () =>
        show('finish', () => {
          const now = readSharedSession();
          if (!now || now.state !== 'active' || now.sessionId !== s.sessionId)
            throw Error('La squadra è cambiata.');
          finalizeSharedSession(now);
          if (!saveSharedSession(now))
            throw Error('Salvataggio non riuscito. Esporta la copia da Ripristina.');
          void persistSharedSession(now);
          queueMicrotask(showLobby);
        });
  }
  function start() {
    const fresh = readSharedSession();
    if (fresh) dashboard(fresh);
    else welcome();
  }
  $('guide').onclick = () => guide();
  $('home').onclick = start;
  start();
}
