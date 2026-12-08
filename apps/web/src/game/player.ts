import { normalizeNickname, savePreferences } from '../persistence/preferences';
import type { Preferences } from '../persistence/preferences';

export class Player {
  nickname?: string;

  constructor(private preferences: Preferences, private storage?: Storage) {
    this.nickname = preferences.nickname;
  }

  choose(value: string, remember: boolean) {
    const nickname = normalizeNickname(value);
    if (!nickname) return {ok: false, persisted: false};
    this.nickname = nickname;
    this.preferences.nickname = remember ? nickname : undefined;
    return {ok: true, persisted: savePreferences(this.storage, this.preferences)};
  }

  newIdentity() {
    if (!this.nickname) throw new Error('Nickname richiesto.');
    return {id: globalThis.crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, nickname: this.nickname};
  }
}
