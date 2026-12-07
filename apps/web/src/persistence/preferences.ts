export interface Preferences { version: 1; muted: boolean; reducedMotion: boolean; }
export const defaultPreferences: Readonly<Preferences> = { version: 1, muted: false, reducedMotion: false };
// Persistence, migration, and malformed-storage recovery are not implemented yet.
