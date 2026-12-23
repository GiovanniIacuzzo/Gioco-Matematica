import { advances, closeHeat, official, running, validCup, validOfficial, type Cup } from './cup.ts';
export const demo = import.meta.env?.VITE_STATIC_DEMO === '1';
import { report } from './score.ts';
import { gameCatalog, type CatalogGameId } from './catalog.ts';
export interface SharedAttempt {
  attemptId: string;
  levelId: string;
  levelVersion: string;
  score: number;
  maximum: 100;
  state: 'concluded' | 'abandoned' | 'numeric-error';
  startedAt: string;
  concludedAt: string;
  details: Record<string, unknown>;
}
export interface Participation {
  status: 'not-started' | 'in-progress' | 'completed';
  gameVersion: string;
  scoringVersion: string;
  levelVersions: string[];
  attempts: SharedAttempt[];
  selectedAttemptIds: (string | null)[];
  levelScores: (number | null)[];
  total: number;
  finalizedAt: string | null;
}
export interface SharedSession {
  cup?: Cup;
  schemaVersion: 2;
  gameId: 'collection';
  sessionId: string;
  teamName: string;
  codeRevision: string;
  state: 'active' | 'completed';
  startedAt: string;
  finalizedAt: string | null;
  revision: number;
  games: Record<CatalogGameId, Participation>;
  total: number;
  maximum: 600 | 900;
  saveState: 'pending' | 'saved';
}
const KEY = import.meta.env?.VITE_MARBLE_ONLY === '1' ? 'marble:cup:v1' : 'matematica:cup:v1';
export function newSharedSession(teamName: string, id: string = crypto.randomUUID()): SharedSession {
  const make = (gameVersion: string, scoringVersion: string, levelVersions: string[]): Participation => ({
    status: 'not-started',
    gameVersion,
    scoringVersion,
    levelVersions,
    attempts: [],
    selectedAttemptIds: [null, null, null],
    levelScores: [null, null, null],
    total: 0,
    finalizedAt: null,
  });
  return {
    schemaVersion: 2,
    gameId: 'collection',
    sessionId: id,
    teamName,
    codeRevision: import.meta.env?.VITE_RUSCELLO_REVISION ?? 'working',
    state: 'active',
    startedAt: new Date().toISOString(),
    finalizedAt: null,
    revision: 1,
    games: {
      'curve-architect': make('1.0.0', 'nodes-v1', ['1.0.0', '1.0.0', '1.0.0']),
      ruscello: make('2.0.0', 'hydro-v2', ['2.0.0', '2.0.0', '2.0.0']),
      'marble-star-challenge': make('1.0.0', 'stars-proportional-v1', ['1.0.0', '1.0.0', '1.0.0']),
    },
    total: 0,
    maximum: 900,
    saveState: 'pending',
  };
}
export function readSharedSession(): SharedSession | undefined {
  const raw = rawSession()?.raw;
  if (!raw) return;
  return parseSession(raw);
}
export function parseSession(raw: string): SharedSession | undefined {
  try {
    const x = JSON.parse(raw);
    if (
      !x ||
      (x.cup && !validCup(x.cup)) ||
      x.schemaVersion !== 2 ||
      x.gameId !== 'collection' ||
      typeof x.sessionId !== 'string' ||
      typeof x.teamName !== 'string' ||
      !x.teamName.trim() ||
      [...x.teamName].length > 24 ||
      !['active', 'completed'].includes(x.state) ||
      !Number.isSafeInteger(x.revision) ||
      x.revision < 1 ||
      x.maximum !== (x.games?.['curve-architect'] ? 900 : 600) ||
      !Number.isInteger(x.total) ||
      !x.games
    )
      return undefined;
    if (x.maximum === 600 && x.state === 'active') {
      x.games['curve-architect'] = newSharedSession(x.teamName, x.sessionId).games['curve-architect'];
      x.maximum = 900;
      x.revision++;
      x.saveState = 'pending';
    }
    let total = 0;
    for (const { id } of gameCatalog) {
      if (x.maximum === 600 && id === 'curve-architect') continue;
      const g = x.games[id];
      if (
        !g ||
        !['not-started', 'in-progress', 'completed'].includes(g.status) ||
        !Array.isArray(g.levelVersions) ||
        g.levelVersions.length !== 3 ||
        !Array.isArray(g.attempts) ||
        !Array.isArray(g.selectedAttemptIds) ||
        g.selectedAttemptIds.length !== 3 ||
        !Array.isArray(g.levelScores) ||
        g.levelScores.length !== 3 ||
        !Number.isInteger(g.total)
      )
        return undefined;
      const scores = g.levelScores as (number | null)[];
      const sum = scores.reduce<number>((n, v) => n + (v ?? 0), 0);
      if (
        scores.some((v) => v !== null && (!Number.isInteger(v) || v < 0 || v > 100)) ||
        sum !== g.total ||
        (g.status === 'completed') !== scores.every((v) => v !== null)
      )
        return undefined;
      for (let i = 0; i < 3; i++) {
        const selected = g.selectedAttemptIds[i],
          score = g.levelScores[i];
        if (selected === null) {
          if (score !== null) return undefined;
          continue;
        }
        const a = g.attempts.find((row: SharedAttempt) => row.attemptId === selected);
        if (!a || a.state !== 'concluded' || a.score !== score) return undefined;
      }
      total += g.total;
    }
    if (
      total !== x.total ||
      (x.state === 'completed' && !x.finalizedAt) ||
      (x.state === 'active' && x.finalizedAt !== null)
    )
      return undefined;
    return x as SharedSession;
  } catch {
    return undefined;
  }
}
export const storageKey = KEY;
const archivePrefix = KEY + ':archive:';
function stores() {
  const available: Storage[] = [];
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      const store = window[name];
      store.getItem(KEY);
      available.push(store);
    } catch {
      /* Browser policy */
    }
  }
  return available;
}
function rawSession() {
  for (const store of stores()) {
    const raw = store.getItem(KEY);
    if (raw !== null) return { raw, store };
  }
}
export function hasSessionData() {
  return !!rawSession();
}
function same(a: SharedSession, b: SharedSession) {
  return JSON.stringify({ ...a, saveState: null }) === JSON.stringify({ ...b, saveState: null });
}
function notice(message: string, session?: SharedSession) {
  if (typeof window !== 'undefined' && window.dispatchEvent)
    window.dispatchEvent(new CustomEvent('station-save', { detail: { message, session } }));
}
export function temporary() {
  try {
    return rawSession()?.store === window.sessionStorage;
  } catch {
    return false;
  }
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
export function backupData() {
  return stores().map((store) => {
    const data: Record<string, string> = {};
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)!;
      if (
        k === KEY ||
        k.startsWith(archivePrefix) ||
        k === 'marble:arena:2' ||
        k === 'hydro:arena:v2' ||
        k === 'curve-architect-v1-app' ||
        k === 'ruscello:collection:history:v1'
      )
        data[k] = store.getItem(k)!;
    }
    return data;
  });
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
  if (report(s, KEY === 'marble:cup:v1').complete) finalizeSharedSession(s);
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
  if (!validOfficial(parsed) || parsed.cup.practice !== (KEY === 'marble:cup:v1'))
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
