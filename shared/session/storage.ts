import { availableStores, scopedKey, authenticated } from './profile.ts';
export const practice = import.meta.env?.VITE_MARBLE_ONLY === '1';
export const KEY = scopedKey(practice ? 'marble:cup:v2' : 'matematica:cup:v4');
export const archivePrefix = KEY + ':archive:';
export function stores() {
  return availableStores(KEY);
}
export function rawSession() {
  for (const store of stores()) {
    const raw = store.getItem(KEY);
    if (raw !== null) return { raw, store };
  }
}
export function hasSessionData() {
  return !!rawSession();
}
export function temporary() {
  try {
    return rawSession()?.store === window.sessionStorage;
  } catch {
    return false;
  }
}
export function backupData() {
  return stores().map((store) => {
    const data: Record<string, string> = {};
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)!;
      if (
        k === KEY ||
        k.startsWith(archivePrefix) ||
        (!authenticated() &&
          (k === 'marble:arena:3' ||
            k === 'hydro:arena:v2' ||
            k === 'curve-architect-v2-app' ||
            k === 'ruscello:collection:history:v1'))
      )
        data[k] = store.getItem(k)!;
    }
    return data;
  });
}
