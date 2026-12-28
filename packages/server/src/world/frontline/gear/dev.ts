import { LASTS_MS, MASTER_MS, deedsFor, isCrude, kitKnown, titleOf, TOP_RANK } from '@frontier/shared/frontline';
import type { GearDevCommand } from '@frontier/shared';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { setDeeds } from '../../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { layArms } from './arms.ts';
import { dressForTheWar } from './kit.ts';
import { setMastery } from './mastery.ts';
import { writeWear } from './wear.ts';

/** `/rank 5`, `/kit`, `/arms`, `/wear 20`, `/mastery 100`. */
export function frontGear(zone: Zone, p: PlayerEntity, c: Extract<GearDevCommand, { k: 'front' }>): string {
  if (!zone.front) return 'Only in the second world.';
  switch (c.do) {
    case 'rank': { const n = Math.max(1, Math.min(TOP_RANK, c.n ?? 1)); setDeeds(zone, p, deedsFor(n)); return `Rank ${n}: ${titleOf(n)}.`; }
    case 'kit': dressForTheWar(p); sendInventory(p); return 'The camp had one left.';
    case 'arms': layArms(zone, 'brutes_maul', p.move.x + Math.sin(p.move.yaw) * 2, p.move.z + Math.cos(p.move.yaw) * 2, p.move.yaw); return 'Somebody big has just lost it.';
    case 'mastery': return setMastery(zone, p, kitKnown(p.classId, p.build.known), (c.n ?? 100) / 100, MASTER_MS);
    case 'wear': {
      const left = Math.max(0, Math.min(100, c.n ?? 11)), gear = Object.fromEntries(Object.entries(p.inv.gear).map(([k, i]) => [k, i && !isCrude(i) ? { ...i, worn: Math.round(LASTS_MS * (1 - left / 100)) } : i])) as typeof p.inv.gear;
      p.inv = { ...p.inv, gear };
      writeWear(p, 1, true);
      return `What you wear is good for another ${((left / 100) * LASTS_MS / 3_600_000).toFixed(1)} hours of fighting. The camp\'s own never wears out.`;
    }
  }
}
