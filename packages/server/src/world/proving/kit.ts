import { randomUUID } from 'node:crypto';
import { fullSet, mulberry32, treeOf } from '@frontier/shared';
import { crudeKit, lessonsFor, strengthFor } from '@frontier/shared/frontline';
import { lessonsAt, pointsAt, type Kit } from '@frontier/shared/proving';
import { sendInventory } from '../../sim/combat/loot.ts';
import { recalcStats } from '../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';
import { school } from '../frontline/gear/dev.ts';
import { changePurse } from '../purse.ts';
import { takeTree } from '../talents.ts';

/** Enough to forget one's talents as often as one likes: here nobody has to think twice about it. */
const COINS = 1_000_000;
/** The same power is the same gear for everybody, every time: what is measured here is the class and not the dice. */
const DICE = 7;

/** Lessons, points, gear and talents as the kit says. His class is his already. */
export function dress(zone: Zone, p: PlayerEntity, kit: Kit): void {
  const role = { tank: 'tank', healer: 'heal', damage: 'damage' } as const, { classId } = p;
  school(p, Math.round(lessonsFor(classId).length * lessonsAt(kit.rank)), pointsAt(kit.rank));
  p.inv = { ...p.inv, bag: [], gear: kit.power > 100 ? fullSet(classId, strengthFor(kit.power), 'uncommon', mulberry32(DICE), () => randomUUID(), { role: role[treeOf(kit.tree).role] }) : crudeKit(classId, () => randomUUID()).gear };
  if (p.inv.coins < COINS) p.inv = changePurse(p.inv, COINS - p.inv.coins);
  takeTree(zone, p, kit.tree);
  recalcStats(p);
  p.hp = p.stats.maxHp;
  sendInventory(p);
}
