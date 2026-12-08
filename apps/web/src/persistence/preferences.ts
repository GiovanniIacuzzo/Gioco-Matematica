const key = 'ruscello:preferences:v1';

export interface Preferences {
  volume: number;
  muted: boolean;
  radius: number;
  nickname?: string;
}

export function browserStorage(): Storage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}

export function normalizeNickname(value: string) {
  const name = value.trim().normalize('NFC');
  return name && [...name].length <= 24 && !/[\p{Cc}]/u.test(name) ? name : undefined;
}

export function loadPreferences(storage?: Storage): Preferences {
  const defaults = {volume: .25, muted: false, radius: .32};
  try {
    const data = JSON.parse(storage?.getItem(key) ?? 'null');
    if (!data || data.version !== 1) return defaults;
    return {
      volume: Number.isFinite(data.volume) && data.volume >= 0 && data.volume <= 1 ? data.volume : defaults.volume,
      muted: typeof data.muted === 'boolean' ? data.muted : defaults.muted,
      radius: Number.isFinite(data.radius) && data.radius >= .2 && data.radius <= .32 ? data.radius : defaults.radius,
      nickname: typeof data.nickname === 'string' ? normalizeNickname(data.nickname) : undefined,
    };
  } catch { return defaults; }
}

export function savePreferences(storage: Storage | undefined, preferences: Preferences) {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify({version: 1, ...preferences}));
    return true;
  } catch { return false; }
}
