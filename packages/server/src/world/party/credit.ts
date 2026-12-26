import { joined, trueDx } from '@frontier/shared';
import type { EnemyEntity, PlayerEntity } from '../../sim/entities.ts';

/** This near to where it fell, a party member shares in it, whether or not they got a blow in. */
export const SHARE_M = 60;

/** Everybody with a share in a kill: whoever fought, and their friends near by. */
export function withParty(e: EnemyEntity, fought: readonly PlayerEntity[]): PlayerEntity[] {
  const all = new Set(fought);
  for (const p of fought) for (const m of p.party?.members ?? []) {
    const o = m.player;
    if (o && o.zoneKey === p.zoneKey && joined(o.move.x, o.move.z, e.move.x, e.move.z) && Math.hypot(trueDx(e.move.x, o.move.x), o.move.z - e.move.z) <= SHARE_M) all.add(o);
  }
  return [...all];
}
