import { taleXp } from '@frontier/shared';
import type { NpcEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { far, keepUp, leaves, look, meeting as told, on, speak, type Line, type Meeting } from '../../vale/meeting.ts';
import { extra, extrasOf, lift, says, type Piece, type Run } from '../../vale/pieces.ts';
import type { P } from './road.ts';

/**
 * The plainest kind of meeting, for those that are only words: somebody comes and says what he has to say. Whoever stands still hears the
 * rest of it, whoever walks on has something called after him.
 */
export interface Passing extends Pick<Meeting, 'id' | 'title' | 'body' | 'name' | 'comes' | 'end' | 'share' | 'coins' | 'goods' | 'roams'> {
  /** Everybody of the right level, if left out. */
  meant?: Meeting['meant'];
  opens: readonly Line[];
  /** Called after whoever walks on, and what one reads then. */
  goes: string; left: string;
  /** What one reads when one stands still, and what is said then. */
  stands: string; stays: readonly Line[];
  /** What he has with him. */
  with?: Has;
}
/** Its body, so many metres before him (behind him: less than none), and how high he holds it. `down`: put on the ground beside whoever stands still. */
export interface Has { body: string; ahead: number; up?: number; down?: true }
/** It goes along with him, from the first moment to the last. */
export function carries(zone: Zone, run: Run, e: NpcEntity, h: Has, p?: { move: P }): void {
  const set = h.down && run.step === 3 && p, dx = Math.sin(e.move.yaw), dz = Math.cos(e.move.yaw), x = set ? p.move.x + dz * 0.8 : e.move.x + dx * h.ahead, z = set ? p.move.z - dx * 0.8 : e.move.z + dz * h.ahead;
  const it = extrasOf(zone, run, 'with')[0] ?? extra(zone, run, h.body, '', x, z, e.move.yaw, 'with');
  it.move.x = x; it.move.z = z; it.move.yaw = e.move.yaw; lift(zone, it, zone.collision.height(x, z) + (set ? 0 : h.up ?? 0)); zone.grid.update(it);
}
/** `here`: whom they are for. `most`: it pays no more than work of this level. */
export const passing = (here: Meeting['meant'], most: number) => ({ opens, goes, left, stands, stays, meant = here, with: has, ...d }: Passing, at: () => P): Piece => told({
  ...d, meant, get at() { return at(); }, r: 70, ...(has ? { beside: (zone: Zone, run: Run, e: NpcEntity, p: { move: P }) => carries(zone, run, e, has, p) } : {}),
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
