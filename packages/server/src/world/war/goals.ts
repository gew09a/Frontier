import type { PlayerEntity } from '../../sim/entities.ts';
import { advance, openGoals } from '../vale/tales.ts';
import type { War } from './types.ts';

/** Quests about holds: that one is free, by whoever's hand and since whenever, or that somebody has set foot in it. */
export function creditHolds(w: War, p: PlayerEntity): void {
  if (p.tales.active.length === 0) return;
  for (const { tale, i, goal } of openGoals(p, 'hold')) if (w.holds.get(goal.id)?.s.owner === 'free') advance(p, tale.id, i);
  for (const { tale, i, goal } of openGoals(p, 'enter')) {
    const h = 'hold' in goal ? w.holds.get(goal.hold) : undefined;
    if (h && Math.hypot(h.def.x - p.move.x, h.def.z - p.move.z) <= h.def.r + 4) advance(p, tale.id, i);
  }
}
