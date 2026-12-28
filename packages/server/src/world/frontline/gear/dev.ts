import { deedsFor, titleOf, TOP_RANK } from '@frontier/shared/frontline';
import type { GearDevCommand } from '@frontier/shared';
import { sendInventory } from '../../../sim/combat/loot.ts';
import { setDeeds } from '../../../sim/combat/progression.ts';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';
import { layArms } from './arms.ts';
import { dressForTheWar } from './kit.ts';

/** `/rank 5`, `/kit`, `/arms`, `/wear 20`. */
export function frontGear(zone: Zone, p: PlayerEntity, c: Extract<GearDevCommand, { k: 'front' }>): string {
  if (!zone.front) return 'Only in the second world.';
  switch (c.do) {
    case 'rank': { const n = Math.max(1, Math.min(TOP_RANK, c.n ?? 1)); setDeeds(zone, p, deedsFor(n)); return `Rank ${n}: ${titleOf(n)}.`; }
    case 'kit': dressForTheWar(p); sendInventory(p); return 'The camp had one left.';
    case 'arms': layArms(zone, 'brutes_maul', p.move.x + Math.sin(p.move.yaw) * 2, p.move.z + Math.cos(p.move.yaw) * 2, p.move.yaw); return 'Somebody big has just lost it.';
    default: return 'Not yet.';
  }
}
