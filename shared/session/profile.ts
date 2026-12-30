// The authenticated build configures this before importing the application.
const root = 'mig:profile:1:';
let prefix = '';
let personal = false;
export function bindProfile(id: string, remember: boolean) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('Profilo non valido');
  prefix = root + id + ':';
  personal = remember;
}
export function school() {
  return !!prefix && !personal;
}
export function authenticated() {
  return !!prefix;
}
export function scopedKey(key: string) {
  return prefix + key;
}
export function gameStore() {
  return school() ? window.sessionStorage : window.localStorage;
}
export function availableStores(key: string) {
  const result: Storage[] = [];
  for (const name of (prefix
    ? [school() ? 'sessionStorage' : 'localStorage']
    : ['localStorage', 'sessionStorage']) as ('sessionStorage' | 'localStorage')[]) {
    try {
      const store = window[name];
      store.getItem(key);
      result.push(store);
    } catch {
      /* unavailable */
    }
  }
  return result;
}
export function clearProfile(store: Storage) {
  if (!prefix) throw Error('Nessun profilo attivo');
  for (let i = store.length - 1; i >= 0; i--) {
    const k = store.key(i);
    if (k?.startsWith(prefix)) store.removeItem(k);
  }
}
