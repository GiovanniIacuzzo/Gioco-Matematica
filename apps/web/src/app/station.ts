import {
  backupData,
  readSharedSession,
  storageKey,
  temporary,
  parseSession,
  type SharedSession,
} from '../../../../shared/session';
import { report } from '../../../../shared/score';
const practice = import.meta.env.VITE_MARBLE_ONLY === '1';
function download(name: string, data: string, type: string) {
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function exportTeam(s: SharedSession) {
  download(
    'Squadra-' + s.sessionId + '.json',
    JSON.stringify({ ...s, result: report(s, practice) }, null, 2),
    'application/json',
  );
}
export function exportScores() {
  const entries = new Map<string, SharedSession>();
  for (const store of backupData())
    for (const [k, v] of Object.entries(store)) {
      if (k !== storageKey && !k.startsWith(storageKey + ':archive:')) continue;
      const session = parseSession(v);
      if (session) entries.set(session.sessionId, session);
    }
  const rows = [
    [
      'Squadra',
      'Punteggio / 100',
      'Prove',
      'Stato',
      'Marble',
      'Curve',
      'Hydro',
      'Stato salvataggio',
      'Sessione',
      'Inizio UTC',
      'Fine UTC',
    ],
  ];
  for (const s of entries.values()) {
    const r = report(s, practice);
    rows.push([
      s.teamName,
      String(r.score100).replace('.', ','),
      r.played + ' di ' + r.count,
      r.complete ? 'Completa' : s.state === 'completed' ? 'Parziale' : 'In corso',
      ...['marble-star-challenge', 'curve-architect', 'ruscello'].map((id) =>
        String(r.games.find((g) => g.id === id)?.score100 ?? '').replace('.', ','),
      ),
      s.saveState === 'saved' ? 'Confermato' : 'In attesa',
      s.sessionId,
      s.startedAt,
      s.finalizedAt ?? '',
    ]);
  }
  const quote = (s: string) => '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
  download(
    'Risultati-' + Date.now() + '.csv',
    '\uFEFF' + rows.map((row) => row.map(quote).join(';')).join('\r\n'),
    'text/csv;charset=utf-8',
  );
}
export function saveLabel(s: SharedSession) {
  if (s.saveState === 'saved') return 'Salvato su questo computer';
  return temporary() ? 'Solo in questa scheda · Tienila aperta' : 'Salvato nel browser · Invio in attesa';
}
export function monitor() {
  let failed: SharedSession | undefined;
  const alert = document.createElement('div');
  alert.className = 'save-failure';
  alert.hidden = true;
  alert.setAttribute('role', 'alert');
  document.body.append(alert);
  window.addEventListener('station-save', (e) => {
    const detail = (e as CustomEvent).detail;
    const current = readSharedSession();
    const label = document.getElementById('session-save');
    const sync = document.getElementById('save-now');
    if (sync && current) sync.hidden = current.saveState === 'saved';
    if (current && label) {
      label.textContent = saveLabel(current);
      label.dataset.state = current.saveState;
    }
    if (detail.session) {
      failed = detail.session;
      alert.replaceChildren(document.createTextNode(detail.message + ' '));
      const b = document.createElement('button');
      b.textContent = 'Scarica copia';
      b.onclick = () => exportTeam(detail.session);
      alert.append(b);
      alert.hidden = false;
    } else if (
      detail.message === 'saved' &&
      failed &&
      current?.sessionId === failed.sessionId &&
      current.revision >= failed.revision
    ) {
      failed = undefined;
      alert.hidden = true;
    }
  });
  window.addEventListener('beforeunload', (e) => {
    if (failed) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
}
