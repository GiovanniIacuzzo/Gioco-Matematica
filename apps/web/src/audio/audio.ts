export interface AudioController {
  setMuted(muted: boolean): void;
  dispose(): void;
}
// Browser audio activation and resource loading are pending.
