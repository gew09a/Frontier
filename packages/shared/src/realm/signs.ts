import { hypot } from '../exact.ts';
import { doorsOf, hasDoor, type Keeper, type SignOf } from '../sense/doors.ts';
import type { RegionPlan } from './plan.ts';

/**
 * What hangs over the doors of the continent. The same promise as in Briarvale: behind every sign stands somebody who sells what it says, and
 * a forge where nobody does has a fire and no sign. Asked of the people of the country, so whoever moves in hangs one out.
 */
/** Weapons at the first glance, then what one wears; whoever has neither sells a little of everything. */
function sells(p: RegionPlan, id: string): SignOf | null {
  const who = p.book.people[id]; if (!who) return null;
  if (who.inn) return 'inn'; if (who.trainer === 'mage') return 'magic';
  const racks = (who.vendor ? p.book.vendors[who.vendor]?.racks : undefined) ?? [], arms = racks.filter((r) => r.slot === 'weapon' || r.slot === 'offhand').length;
  return !who.vendor ? null : arms > 0 && arms * 2 >= racks.length ? 'weapons' : racks.length > 0 ? 'armor' : 'general';
}
/** Hung up once, when the country is laid out. `null`: somebody has looked, and there is nothing to buy here. */
export function hangSigns(plans: readonly RegionPlan[]): void {
  for (const p of plans) {
    const keepers = [...p.people].map(([id, at]): Keeper => ({ x: at.x, z: at.z, sign: sells(p, id) })).filter((k) => k.sign !== null);
    for (const { hub } of p.places.values()) if (hub) {
      const near = keepers.filter((k) => hypot(k.x - hub.square.x, k.z - hub.square.z) < hub.r + 40), houses = hub.structures.filter((s, i) => hasDoor(s.kind) && (!hub.town || hub.open?.includes(i))), { signs } = doorsOf(houses, near);
      for (const s of hub.structures) if (hasDoor(s.kind)) s.sign = signs.get(s) ?? null;
    }
  }
}
