import { randomUUID } from 'node:crypto';
import { equip, fullSet, taughtBy } from '@frontier/shared';
import { recalcStats, setLevel } from '../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { changePurse } from '../purse.ts';
import { refreshBuild } from '../talents.ts';

/** There are no levels in the second world: everybody stands where today's fights begin to be at their best, and there he stays. */
export const SHORE_LEVEL = 12;

/** Somebody steps out of the portal for the first time, with what the camp can spare: what his class knows by then, and a crude kit. */
export function beginOnTheShore(zone: Zone, p: PlayerEntity): void {
  p.skills = taughtBy(p.classId, SHORE_LEVEL);
  // Set before it is said, or everybody would be told that he has risen.
  p.level = SHORE_LEVEL; setLevel(zone, p, SHORE_LEVEL);
  p.self.xp = 0;
  refreshBuild(p);
  for (const item of Object.values(fullSet(p.classId, SHORE_LEVEL, 'common', zone.rng, () => randomUUID(), { role: 'damage' }))) {
    if (!item) continue;
    const r = equip({ bag: [item, ...p.inv.bag], gear: p.inv.gear }, item.uid, { classId: p.classId, level: Infinity }, Infinity);
    if (r.ok) p.inv = { ...p.inv, bag: r.bag, gear: r.gear };
  }
  p.inv = changePurse(p.inv, 0, { potion: 5, stew: 5, horse_brown: 1 });
  recalcStats(p);
  p.hp = p.stats.maxHp;
}
