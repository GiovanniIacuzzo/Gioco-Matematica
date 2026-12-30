import { official } from '../cup.ts';
import type { SharedSession } from './types.ts';
import { archivePrefix, stores, rawSession } from './storage.ts';
import { parseSession } from './validation.ts';
export const demo = import.meta.env?.VITE_STATIC_DEMO === '1';
function readSharedSession() {
  const raw = rawSession()?.raw;
  return raw ? parseSession(raw) : undefined;
}
export function notice(message: string, session?: SharedSession) {
  if (typeof window !== 'undefined' && window.dispatchEvent)
    window.dispatchEvent(new CustomEvent('station-save', { detail: { message, session } }));
}
export async function send(s: SharedSession, foreground = false) {
  if (demo || (s.cup && !Object.keys(s.cup.rounds).length)) return true;
  const revision = s.revision;
  try {
    const r = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s.cup ? official(s) : s),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
      if (
        foreground &&
        readSharedSession()?.sessionId === s.sessionId &&
        readSharedSession()?.revision === revision &&
        [400, 409, 413].includes(r.status)
      )
        notice(
          r.status === 409
            ? 'Conflitto tra versioni. Esporta la copia prima di ricaricare.'
            : 'Il servizio ha rifiutato il risultato. Esporta la copia.',
          s,
        );
      return false;
    }
    const x = await r.json();
    return (
      x.saved === true && x.sessionId === s.sessionId && x.revision === revision && s.revision === revision
    );
  } catch {
    return false;
  }
}
let syncing = false;
export async function syncArchived() {
  if (syncing) return;
  syncing = true;
  try {
    for (const store of stores()) {
      const keys = Array.from({ length: store.length }, (_, i) => store.key(i)).filter(
        (k): k is string => !!k?.startsWith(archivePrefix),
      );
      for (const key of keys) {
        try {
          const s = JSON.parse(store.getItem(key)!) as SharedSession;
          if (s?.state !== 'completed' || s.saveState !== 'pending' || key !== archivePrefix + s.sessionId)
            continue;
          if (await send(s)) store.setItem(key, JSON.stringify({ ...s, saveState: 'saved' }));
        } catch {
          /* Preserve unreadable backups for manual export. */
        }
      }
    }
  } finally {
    syncing = false;
  }
}
