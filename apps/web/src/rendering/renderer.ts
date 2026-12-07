/** Implement after selecting the 2D renderer. Never infer physical volume from pixels. */
export interface Renderer {
  resize(widthPx: number, heightPx: number, pixelRatio: number): void;
  dispose(): void;
}
