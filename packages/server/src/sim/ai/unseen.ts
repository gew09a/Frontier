import { sightOf, surer, type Hiding } from '@frontier/shared/frontline';
import type { EnemyEntity, PlayerEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';

/**
 * Whoever goes crouched (the second world, "behind the lines": world/frontline/deep/sneak.ts says who does, and what hides him). Here is only what the eyes of an
 * enemy make of it (shared frontline/deep/sneak.ts). Nobody who walks upright is in this list, and for him nothing of it is asked.
 */
export interface Crouch extends Hiding {
  cover: number; dark: number; moves: boolean;
  /** How sure they are by now, all of them together: 1, and the one who looks has seen him. */ seen: number;
  /** When somebody has last had him in sight, and when somebody last stood near enough to see him upright. */ sightAt: number; watchedAt: number;
  /** Where there is fighting, or has been a moment ago. */ noises: ReadonlyMap<number, Noise>;
}
export interface Noise { readonly x: number; readonly z: number; readonly until: number }
export const CROUCHED = new WeakMap<PlayerEntity, Crouch>();

const hears = (zone: Zone, at: { x: number; z: number }, c: Crouch, m: number): boolean => { for (const n of c.noises.values()) if (n.until > zone.now && Math.hypot(n.x - at.x, n.z - at.z) < m) return true; return false; };
/**
 * One look at somebody who is `far` metres off and in plain view, `ms` after the last one. True: he overlooks him, for now. `reach`: from how far he would notice him
 * upright; `e` left out: somebody up on a lookout, who looks everywhere.
 */
export function overlooks(zone: Zone, p: PlayerEntity, far: number, reach: number, ms: number, earM: number, e: EnemyEntity | null, at: { x: number; z: number }): boolean {
  const c = CROUCHED.get(p); if (!c) return false; c.watchedAt = zone.now;
  const turn = e ? Math.atan2(p.move.x - e.move.x, p.move.z - e.move.z) - e.move.yaw : 0, off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
  const more = surer(far, sightOf(reach, c, { off, /* Whoever has been sent to look for us looks everywhere. */ alert: e?.march?.yard != null || (c.noises.size > 0 && hears(zone, at, c, earM)), asleep: e?.ai.doing === 'sleep' }), ms);
  if (more > 0) { c.sightAt = zone.now; c.seen = Math.min(1, c.seen + more); }
  return c.seen < 1 || more === 0;
}
