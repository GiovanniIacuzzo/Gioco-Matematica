import {authenticated} from '../../../../shared/session/profile.ts';
import { report } from '../../../../shared/score';
import {
  archiveTeam,
  backupData,
  readSharedSession,
  storageKey,
  hasSessionData,
} from '../../../../shared/session';
const home = () => new URL('./', document.baseURI).href;
export function exportStation() {
  const link = document.createElement('a');
  link.download = 'Postazione-' + new Date().toISOString().replaceAll(':', '-') + '.json';
  const key=authenticated()?'matematica:cup:v4':storageKey;
  const stores=backupData().map(data=>Object.fromEntries(Object.entries(data).map(([k,v])=>[k.replace(storageKey,key),v])));
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify({ date: new Date(), storageKey:key, stores }, null, 2)], {
      type: 'application/json',
    }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function installRecovery() {
  const modal = document.createElement('dialog');
  modal.className = 'station-panel';
  modal.id = 'station-panel';
  modal.innerHTML = `<form method="dialog"><div class="station-tag">GESTIONE POSTAZIONE</div>
 <h2 id="station-title"></h2><p id="station-info"></p><p id="station-error" role="alert"></p>
 <button type="button" id="station-confirm"></button>
 <button type="button" id="station-reload">Ricarica la squadra attuale</button>
 <button type="button" id="station-export">Esporta copia locale</button>
 <button type="submit" id="station-cancel">Annulla · Esc</button></form>`;
  modal.setAttribute('aria-labelledby', 'station-title');
  document.body.append(modal);
  const get = (id: string) => modal.querySelector<HTMLButtonElement>('#station-' + id)!;
  get('reload').onclick = () => location.replace(home());
  get('export').onclick = exportStation;
  function show(action: 'recover' | 'change' | 'finish' = 'recover', finish?: () => void) {
    const before = readSharedSession(),
      ending = action === 'finish';
    get('title').textContent = ending
      ? 'Concludere la sessione?'
      : action === 'change'
        ? 'Cambiare squadra?'
        : 'Ripristina la postazione';
    get('info').textContent = ending
      ? 'Il punteggio attuale diventerà definitivo. Potrai avviare una nuova squadra dal menu.'
      : 'Conserva i risultati registrati e torna alla scelta della squadra. Il lancio in corso e le modifiche non confermate andranno persi. La gara in corso viene consegnata con i punti già ottenuti.';
    if (before?.state === 'active') {
      const r = report(before, import.meta.env.VITE_MARBLE_ONLY === '1');
      if (!r.complete)
        get('info').textContent +=
          ' I tornei ancora da chiudere (' +
          (r.count - r.played) +
          '). Le prove mancanti valgono zero. La chiusura è definitiva.';
    }
    get('error').textContent = '';
    get('confirm').textContent = ending
      ? 'Conferma conclusione'
      : hasSessionData()
        ? 'Archivia e cambia squadra'
        : 'Torna al menu';
    get('reload').hidden = get('export').hidden = action !== 'recover';
    get('confirm').onclick = () => {
      try {
        if (readSharedSession()?.sessionId !== before?.sessionId)
          throw Error('La squadra è cambiata. Ricarica la pagina.');
        if (finish) {
          finish();
          modal.close();
          return;
        }
        archiveTeam();
        location.replace(home());
      } catch (e) {
        get('error').textContent = (e as Error).message;
      }
    };
    if (!modal.open) modal.showModal();
    get('cancel').focus();
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'KeyR' && e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) show();
      }
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element && e.target.closest('[data-recover]')) show();
    },
    true,
  );
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  window.addEventListener('storage', (e) => {
    if (e.key !== storageKey) return;
    try {
      const next = JSON.parse(e.newValue ?? 'null'),
        previous = JSON.parse(e.oldValue ?? 'null');
      if (
        !next ||
        !previous ||
        next.sessionId !== previous.sessionId ||
        next.state !== previous.state ||
        next.revision !== previous.revision
      )
        location.replace(home());
    } catch {
      location.replace(home());
    }
  });
  return show;
}
