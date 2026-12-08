import { normalizeNickname } from './preferences.ts';

export const scoringRules = 'peak-retention-v1';
const namespace = 'ruscello:result:';
const prefix = namespace + 'v1:';

export interface Result {
  version: 1;
  id: string;
  nickname: string;
  level: string;
  rules: string;
  water: number;
  objects: number;
  total: number;
  collected: number;
  outcome: 'won' | 'lost' | 'abandoned' | 'error';
  reason: 'manual' | 'quiet' | 'navigation' | 'reset' | 'player' | 'page' | 'engine';
  date: string;
}

function read(value: string | null): Result | undefined {
  try {
    const r = JSON.parse(value ?? 'null') as Result | null;
    if (!r || r.version !== 1 || typeof r.id !== 'string' || typeof r.nickname !== 'string' ||
      !normalizeNickname(r.nickname) || typeof r.level !== 'string' || typeof r.rules !== 'string' ||
      !Number.isInteger(r.water) || r.water < 0 || r.water > 70 ||
      !Number.isInteger(r.collected) || r.collected < 0 || r.collected > 3 ||
      r.objects !== r.collected * 10 || r.total !== r.water + r.objects ||
      !['won','lost','abandoned','error'].includes(r.outcome) ||
      !['manual','quiet','navigation','reset','player','page','engine'].includes(r.reason) ||
      typeof r.date !== 'string' || !Number.isFinite(Date.parse(r.date))) return undefined;
    if (r.outcome === 'won' || r.outcome === 'lost') {
      if (r.reason !== 'manual' && r.reason !== 'quiet') return undefined;
    }
    return r;
  } catch { return undefined; }
}

export class ResultArchive {
  private storage?: Storage;

  constructor(storage?: Storage) { this.storage = storage; }

  save(result: Result): boolean {
    const key = prefix + result.id;
    try {
      if (!this.storage) return false;
      const previous = read(this.storage.getItem(key));
      if (previous?.id === result.id) return true;
      this.storage.setItem(key, JSON.stringify(result));
      return true;
    } catch { return false; }
  }

  private keys(allVersions = false) {
    const keys: string[] = [];
    if (!this.storage) return keys;
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key?.startsWith(allVersions ? namespace : prefix)) keys.push(key);
    }
    return keys;
  }

  best(level: string, rules = scoringRules): Result | undefined {
    try {
      const rows = this.keys().map(key => read(this.storage!.getItem(key)))
        .filter((r): r is Result => !!r && r.level === level && r.rules === rules &&
          (r.outcome === 'won' || r.outcome === 'lost'));
      return rows.sort((a,b) => b.total - a.total || Date.parse(a.date) - Date.parse(b.date) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))[0];
    } catch { return undefined; }
  }

  clear() {
    if (!this.storage) return false;
    try {
      for (const key of this.keys(true)) this.storage.removeItem(key);
      return true;
    } catch { return false; }
  }
}
