import { advances, closeHeat, official, running, validCup, validOfficial, type Cup } from './cup.ts';
export const demo = import.meta.env?.VITE_STATIC_DEMO === '1';
import { report } from './score.ts';
import { gameCatalog, type CatalogGameId } from './catalog.ts';
import type {SharedSession,SharedAttempt} from './session/types.ts';
export type {SharedSession, SharedAttempt, Participation} from './session/types.ts';
import {newSharedSession} from './session/create.ts';
import {parseSession} from './session/validation.ts';
import {KEY,practice,archivePrefix,rawSession,stores} from './session/storage.ts';
export {KEY as storageKey, temporary, backupData, hasSessionData} from './session/storage.ts';
export {newSharedSession,parseSession};
export function readSharedSession(): SharedSession | undefined {
  const raw = rawSession()?.raw;
  if (!raw) return;
  return parseSession(raw);
}
function same(a: SharedSession, b: SharedSession) {
  return JSON.stringify({ ...a, saveState: null }) === JSON.stringify({ ...b, saveState: null });
}
function notice(message: string, session?: SharedSession) {
  if (typeof window !== 'undefined' && window.dispatchEvent)
    window.dispatchEvent(new CustomEvent('station-save', { detail: { message, session } }));
}
export function saveSharedSession(s: SharedSession) {
  // Existing games and delayed callbacks must never reactivate a detached team.
  const current = readSharedSession();
  if (
    !current ||
    (s.cup && !validCup(s.cup)) ||
    current.sessionId !== s.sessionId ||
    current.revision > s.revision ||
    (current.cup && (!s.cup || !advances(current.cup, s.cup))) ||
    (current.revision === s.revision && !same(current, s)) ||
    (current.state === 'completed' && !same(current, s)) ||
    (Object.keys(current.games) as CatalogGameId[]).some((id) => {
      const prev = current.games[id],
        next = s.games[id];
      if (!next || prev.attempts.length > next.attempts.length) return true;
      if (prev.status === 'completed') return JSON.stringify(prev) !== JSON.stringify(next);
      return prev.attempts.some((a, i) => JSON.stringify(a) !== JSON.stringify(next.attempts[i]));
    }) ||
    (current.state === 'completed' && s.state !== 'completed')
  )
    return false;
  try {
    if (current.saveState === 'saved' && current.revision === s.revision) {
      s.saveState = 'saved';
      return true;
    }
    const store = rawSession()!.store;
    store.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function beginTeam(name: string, cup?: Cup) {
  name = name.trim();
  if (!name || [...name].length > 24) throw Error('Scegli un nome da 1 a 24 caratteri.');
  if (rawSession()) throw Error('Una squadra è già presente. Usa Cambia squadra.');
  const s = newSharedSession(name);
  if (cup) s.cup = cup;
  for (const store of stores()) {
    try {
      store.setItem(KEY, JSON.stringify(s));
      return s;
    } catch {
      /* Try session storage */
    }
  }
  throw Error('Il browser non può salvare. Prova una finestra privata o libera spazio.');
}
export function archiveTeam() {
  const entry = rawSession();
  if (!entry) return;
  const s = readSharedSession();
  if (s) {
    finalizeSharedSession(s);
    // Keep only official results when a team leaves the station.
    if (s.cup) {
      s.games = newSharedSession(s.teamName, s.sessionId).games;
      s.total = 0;
    }
  }
  const key = archivePrefix + (s?.sessionId ?? 'recovery-' + crypto.randomUUID());
  const value = s ? JSON.stringify(s) : entry.raw;
  // Do not discard the only copy when storage is full.
  try {
    if (!s?.cup || Object.keys(s.cup.rounds).length) entry.store.setItem(key, value);
  } catch {
    throw Error('Spazio insufficiente. Esporta la copia e usa una finestra privata.');
  }
  for (const store of stores()) {
    store.removeItem(KEY);
  }
  return s;
}
export function recordSharedAttempt(
  s: SharedSession,
  gameId: CatalogGameId,
  levelIndex: number,
  attempt: SharedAttempt,
) {
  if (
    !Number.isInteger(attempt.score) ||
    attempt.score < 0 ||
    attempt.score > 100 ||
    !Number.isInteger(levelIndex) ||
    s.state !== 'active' ||
    levelIndex < 0 ||
    levelIndex > 2
  )
    return false;
  const g = s.games[gameId],
    i = levelIndex;
  if (g.status === 'completed' || g.attempts.some((a) => a.attemptId === attempt.attemptId)) return false;
  g.attempts.push(structuredClone(attempt));
  g.status = 'in-progress';
  if (attempt.state === 'concluded') {
    const old = g.attempts.find((a) => a.attemptId === g.selectedAttemptIds[i]);
    if (
      !old ||
      attempt.score > old.score ||
      (attempt.score === old.score &&
        (attempt.concludedAt < old.concludedAt ||
          (attempt.concludedAt === old.concludedAt && attempt.attemptId < old.attemptId)))
    ) {
      g.selectedAttemptIds[i] = attempt.attemptId;
      g.levelScores[i] = attempt.score;
    }
  }
  g.total = g.levelScores.reduce<number>((n, x) => n + (x ?? 0), 0);
  g.status = g.levelScores.every((x) => x !== null) ? 'completed' : 'in-progress';
  if (g.status === 'completed') g.finalizedAt = new Date().toISOString();
  s.total = Object.values(s.games).reduce((n, x) => n + x.total, 0);
  s.revision++;
  if (!s.cup) s.saveState = 'pending';
  if (report(s, practice).complete) finalizeSharedSession(s);
  return true;
}
export function finalizeSharedSession(s: SharedSession) {
  if (s.state === 'completed') return true;
  if (s.cup) {
    const id = running(s.cup);
    if (id) closeHeat(s.cup, id);
  }
  s.state = 'completed';
  s.finalizedAt = new Date(
    Math.max(
      Date.now(),
      Date.parse(s.startedAt),
      ...Object.values(s.cup?.rounds ?? {}).map((h) => h.end ?? 0),
    ),
  ).toISOString();
  s.revision++;
  s.saveState = 'pending';
  return true;
}
export function scoreSummary(s: SharedSession) {
  return gameCatalog
    .filter((game) => s.games[game.id])
    .map((game) => ({ game, participation: s.games[game.id] }));
}
async function send(s: SharedSession, foreground = false) {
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
export async function restoreResult(raw: string) {
  if (rawSession()) throw Error('Cambia squadra prima di aprire un file.');
  const parsed = JSON.parse(raw);
  if (!validOfficial(parsed) || parsed.cup.practice !== (practice))
    throw Error('Seleziona un risultato di torneo per questa modalità.');
  const { schemaVersion, gameId, ...data } = official(parsed);
  const s = { ...newSharedSession(data.teamName, data.sessionId), ...data };
  s.saveState = 'pending';
  if (!(await send(s)))
    throw Error('Ripristino non confermato. Controlla il servizio, il file e la sua revisione.');
  if (rawSession()) throw Error('Una squadra è già presente.');
  s.saveState = 'saved';
  for (const store of stores()) {
    try {
      store.setItem(KEY, JSON.stringify(s));
      return s;
    } catch {
      /* Try next store */
    }
  }
  throw Error('Spazio insufficiente per ripristinare il file.');
}
export async function persistSharedSession(s: SharedSession) {
  if (!saveSharedSession(s)) {
    notice('Salvataggio locale non riuscito. Esporta la prova prima di uscire.', s);
    return false;
  }
  if (s.cup && s.saveState === 'saved') return true;
  notice('pending');
  if (!(await send(s, true))) return false;
  const current = readSharedSession();
  if (current?.sessionId !== s.sessionId || current.revision !== s.revision) return false;
  const saved = saveSharedSession({ ...s, saveState: 'saved' });
  if (saved) {
    s.saveState = 'saved';
    notice('saved');
  }
  return saved;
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
