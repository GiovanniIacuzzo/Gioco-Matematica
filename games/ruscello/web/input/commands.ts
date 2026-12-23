import { digStroke } from '../game/session.ts';
import type { Level, Point, Stroke } from '../game/session';

export class ExcavationQueue {
  private pending = new Set<number>();
  private sent = new Set<number>();

  get size() { return this.pending.size; }

  add(level: Level, path: Stroke, radius: number) {
    digStroke(level, path, (x,y) => {
      const index = y * level.domain.nx + x;
      if (!this.sent.has(index)) this.pending.add(index);
    }, radius);
  }

  take() {
    const cells = Uint32Array.from([...this.pending].sort((a,b) => a-b));
    for (const cell of cells) this.sent.add(cell);
    this.pending.clear();
    return cells;
  }

  reset() { this.pending.clear(); this.sent.clear(); }
}

export function shovelControls(canvas: HTMLCanvasElement, queue: ExcavationQueue,
  currentLevel: () => Level, radius: () => number, editable: () => boolean, redraw: () => void) {
  let cursor: Point;
  let active: number | undefined;
  let last: Point | undefined;

  function reset() {
    const level = currentLevel();
    cursor = [(level.dam[0]+level.dam[2])/2, level.diggable[3]-.5];
    if (active !== undefined && canvas.hasPointerCapture(active)) canvas.releasePointerCapture(active);
    active = last = undefined;
    queue.reset();
  }

  function pointer(event: PointerEvent): Point {
    const r = canvas.getBoundingClientRect();
    const {nx, ny} = currentLevel().domain;
    return [Math.max(0, Math.min(nx, (event.clientX-r.left)*nx/r.width)),
      Math.max(0, Math.min(ny, (r.bottom-event.clientY)*ny/r.height))];
  }

  function add(point: Point) {
    queue.add(currentLevel(), [last ?? point,point], radius());
    last = cursor = point;
  }

  canvas.addEventListener('pointerdown', event => {
    if (!editable() || active !== undefined || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    active = event.pointerId;
    last = undefined;
    add(pointer(event));
  });
  canvas.addEventListener('pointermove', event => {
    if (!editable()) return;
    const point = pointer(event);
    if (event.pointerId === active) {
      for (const sample of event.getCoalescedEvents?.() ?? []) add(pointer(sample));
      add(point);
    } else { cursor = point; redraw(); }
  });
  canvas.addEventListener('pointerup', event => {
    if (event.pointerId !== active) return;
    if (editable()) add(pointer(event));
    active = last = undefined;
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (event.pointerId === active) active = last = undefined;
  });
  const moves: Record<string, Point> = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,-1],ArrowUp:[0,1]};
  canvas.addEventListener('keydown', event => {
    if (!editable()) return;
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      const {nx, ny} = currentLevel().domain;
      cursor = [Math.max(0,Math.min(nx-1,cursor[0]+move[0])), Math.max(0,Math.min(ny-1,cursor[1]+move[1]))];
      redraw();
    }
    if (event.code === 'Space') {
      event.preventDefault();
      last = undefined;
      add(cursor);
    }
  });
  reset();
  return {reset, cursor: () => cursor, dragging: () => active !== undefined};
}
