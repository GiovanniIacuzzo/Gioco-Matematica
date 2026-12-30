import { gameStore, scopedKey } from '../../../shared/session/profile.ts';
import { merge, type Store } from './session.ts';
export function openHistory(warn: () => void) {
  const key = 'curve-architect-v2-app';
  let store: Store = { ranking: [], archive: [] };
  function save() {
    try {
      gameStore().setItem(scopedKey(key), JSON.stringify(store));
    } catch {
      warn();
    }
  }
  try {
    const raw = gameStore().getItem(scopedKey(key));
    if (raw) {
      const data = JSON.parse(raw);
      if (!Array.isArray(data.archive)) throw Error();
      store = { ...data, ranking: merge([], data.ranking) };
    }
  } catch {
    warn();
  }
  function archive() {
    if (store.team) {
      delete store.team.race;
      store.archive.push(store.team);
      delete store.team;
    }
    save();
  }
  return { store, save, archive };
}
