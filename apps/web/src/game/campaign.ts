import first from '../../../../content/levels/01-first-stream.json';
import second from '../../../../content/levels/02-stone-switchback.json';
import third from '../../../../content/levels/03-sliding-screen.json';
import type { Level } from './session';

export const levels = [first, second, third] as unknown as Level[];

export class Campaign {
  index = 0;
  get level() { return levels[this.index]!; }
  get hasPrevious() { return this.index > 0; }
  get hasNext() { return this.index + 1 < levels.length; }
  select(id:string) { const i=levels.findIndex(level=>level.id===id); if(i<0)return false;this.index=i;return true; }

  move(delta: -1 | 1) {
    this.index = Math.min(levels.length - 1, Math.max(0, this.index + delta));
  }
}
