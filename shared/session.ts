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
const KEY = import.meta.env?.VITE_MARBLE_ONLY === '1' ? 'marble:practice:v1' : 'ruscello:collection:v1';
export function newSharedSession(teamName: string, id = crypto.randomUUID()): SharedSession {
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
  try {
    const raw = rawSession()?.raw,
      x = JSON.parse(raw ?? 'null');
    if (
      !x ||
      x.schemaVersion !== 2 ||
      x.gameId !== 'collection' ||
      typeof x.sessionId !== 'string' ||
      typeof x.teamName !== 'string' ||
      !x.teamName.trim() ||
      [...x.teamName].length > 24 ||
      !['active', 'completed'].includes(x.state) ||
      !Number.isInteger(x.revision) ||
      x.maximum !== (x.games?.['curve-architect'] ? 900 : 600) ||
      !Number.isInteger(x.total) ||
      !x.games
    )
      return undefined;
    if (x.maximum === 600 && x.state === 'active') {
      x.games['curve-architect'] = newSharedSession(x.teamName,x.sessionId).games['curve-architect'];
      x.maximum = 900;
      x.revision++;
      x.saveState = 'pending';
    }
    let total = 0;
    for (const {id} of gameCatalog) {
      if (x.maximum===600 && id==='curve-architect') continue;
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
      if (sum !== g.total) return undefined;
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
export function saveSharedSession(s: SharedSession) {
  // Existing games and delayed callbacks must never reactivate a detached team.
  const current = readSharedSession();
  if (
    !current ||
    current.sessionId !== s.sessionId ||
    current.revision > s.revision ||
    (current.state === 'completed' && s.state !== 'completed')
  )
    return false;
  try {
    rawSession()!.store.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function beginTeam(name: string) {
  if (rawSession()) throw Error('Una squadra è già presente. Usa Cambia squadra.');
  const s = newSharedSession(name);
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
  if (s) finalizeSharedSession(s);
  const key = archivePrefix + (s?.sessionId ?? 'recovery-' + crypto.randomUUID());
  const value = s ? JSON.stringify(s) : entry.raw;
  // Do not discard the only copy when storage is full.
  try {
    entry.store.setItem(key, value);
  } catch {
    throw Error('Spazio insufficiente. Esporta la copia e usa una finestra privata.');
  }
  for (const store of stores()) {
    store.removeItem(KEY);
    if (KEY === 'ruscello:collection:v1') store.removeItem('ruscello:team:active:v1');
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
        k === 'marble:arena:2' || k === 'hydro:arena:v2' || k === 'curve-architect-v1-app' ||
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
  if (s.state !== 'active' || levelIndex < 0 || levelIndex > 2) return false;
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
  s.saveState = 'pending';
  return true;
}
export function finalizeSharedSession(s: SharedSession) {
  if (s.state === 'completed') return true;
  s.state = 'completed';
  s.finalizedAt = new Date().toISOString();
  s.revision++;
  s.saveState = 'pending';
  return true;
}
export function scoreSummary(s: SharedSession) {
  return gameCatalog.filter(game=>s.games[game.id]).map((game) => ({ game, participation: s.games[game.id] }));
}
async function send(s: SharedSession) {
  const revision = s.revision;
  try {
    const r = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return false;
    const x = await r.json();
    return x.saved === true && x.revision === revision && s.revision === revision;
  } catch {
    return false;
  }
}
export async function persistSharedSession(s: SharedSession) {
  if (!saveSharedSession(s) || !(await send(s))) return false;
  const current = readSharedSession();
  if (current?.sessionId !== s.sessionId || current.revision !== s.revision) return false;
  const saved = saveSharedSession({ ...s, saveState: 'saved' });
  if (saved) s.saveState = 'saved';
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
