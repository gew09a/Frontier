import { joined, trueDx } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';

/** This near to where something has been done, a party member shares in it, whether or not they had a hand in it. */
export const SHARE_M = 60;

/** The others of his party who are near enough to that place, with nothing but air between. */
export const friendsAt = (p: PlayerEntity, x: number, z: number): PlayerEntity[] => (p.party?.members ?? []).flatMap(({ player: o }) =>
  (o && o !== p && o.zoneKey === p.zoneKey && joined(o.move.x, o.move.z, x, z) && Math.hypot(trueDx(x, o.move.x), o.move.z - z) <= SHARE_M ? [o] : []));

/** Everybody with a share in a kill: whoever fought, and their friends near by. */
export function withParty(e: EnemyEntity, fought: readonly PlayerEntity[]): PlayerEntity[] {
  const all = new Set(fought);
  for (const p of fought) for (const o of friendsAt(p, e.move.x, e.move.z)) all.add(o);
  return [...all];
}
