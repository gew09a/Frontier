import { taleXp } from '@frontier/shared';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Line, type Meeting } from '../../vale/meeting.ts';
import { says, type Piece } from '../../vale/pieces.ts';
import type { P } from './road.ts';

/**
 * The plainest kind of meeting, for those that are only words: somebody comes and says what he has to say. Whoever stands still hears the
 * rest of it, whoever walks on has something called after him.
 */
export interface Passing extends Pick<Meeting, 'id' | 'title' | 'body' | 'name' | 'comes' | 'end' | 'share' | 'coins' | 'goods'> {
  /** Everybody of the right level, if left out. */
  meant?: Meeting['meant'];
  opens: readonly Line[];
  /** Called after whoever walks on, and what one reads then. */
  goes: string; left: string;
  /** What one reads when one stands still, and what is said then. */
  stands: string; stays: readonly Line[];
}
/** `here`: whom they are for. `most`: it pays no more than work of this level. */
export const passing = (here: Meeting['meant'], most: number) => ({ opens, goes, left, stands, stays, meant = here, ...d }: Passing, at: () => P): Piece => told({
  ...d, meant, get at() { return at(); }, r: 70,
  tick(m) {
    const { zone, run, e, p, age } = m;
    switch (run.step) {
      case 1: keepUp(zone, e, p); return speak(m, opens) ? on(m, 2, 'Stand still, or walk on') : null;
      case 2:
        look(e, p.move);
        if (far(e, p) > 9) { says(zone, e, goes); run.last = left; return on(m, 4); }
        return p.spd < 0.5 && age > 3000 ? on(m, 3, stands) : null;
      case 3: look(e, p.move); return speak(m, stays) ? on(m, 4) : null;
      default: return leaves(m) ? 'good' : null;
    }
  },
}, (level) => taleXp(Math.min(level, most)));

/** Where no road goes: so many metres straight across. */
export const across = (a: P, b: P, metres: number): P => { const k = metres / Math.hypot(b.x - a.x, b.z - a.z); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k }; };
