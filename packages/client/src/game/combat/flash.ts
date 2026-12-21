import type { EnemyDef } from '@frontier/shared';

/**
 * How bright a body lights up when it is hit. Small enemies may go white for a blink. The bigger
 * the enemy, the more its silhouette matters: its wind-ups are the warnings, and a group hitting
 * it several times a second must never hide them. Bosses therefore glow at the edges instead.
 */
export interface FlashLook { strength: number; /** 0 = whole body, 1 = mostly the outline. */ rim: number }

const BY_RANK: Record<EnemyDef['rank'], FlashLook> = {
  normal: { strength: 1, rim: 0 },
  elite: { strength: 0.6, rim: 0.4 },
  champion: { strength: 0.3, rim: 0.9 },
  boss: { strength: 0.3, rim: 1 },
};
/** I am hit all the time; a strobing hero is tiring to look at. */
const SELF: FlashLook = { strength: 0.55, rim: 0.3 };
const FULL_AGAIN_MS = 250;
/** Fainter than this only costs contrast. */
const FAINT = 0.04;

/**
 * `size` is the weight of the hit (0..1), `sinceMs` the time since this body last flashed. One full
 * flash per quarter second: in between, hits only get the share that has recovered.
 */
export function flashLook(size: number, rank: EnemyDef['rank'], isSelf: boolean, sinceMs: number, calm: boolean, out: FlashLook): FlashLook {
  const base = isSelf ? SELF : BY_RANK[rank];
  const recovered = Math.max(0, Math.min(1, sinceMs / FULL_AGAIN_MS));
  const strength = size * base.strength * recovered * (calm ? 0.5 : 1);
  out.strength = strength < FAINT ? 0 : strength;
  out.rim = base.rim;
  return out;
}
