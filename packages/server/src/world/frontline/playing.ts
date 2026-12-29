import { isActive } from '../../sim/activity.ts';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';

/**
 * Who plays in this world just now, whether he stands on its ground or has gone through a door in it. The war goes by how many there are: it neither
 * goes to sleep nor sends anybody home because the last of them is inside a hall. Whoever keeps people somewhere else hangs himself on INSIDE (halls/part.ts).
 */
export interface Inside { readonly zone: Zone; readonly p: PlayerEntity }
export const INSIDE: ((land: Zone) => Iterable<Inside>)[] = [];

export function* playing(land: Zone): Generator<Inside> {
  for (const p of land.players.values()) if (isActive(land, p)) yield { zone: land, p };
  for (const some of INSIDE) for (const q of some(land)) if (isActive(q.zone, q.p)) yield q;
}
/** Behind some door of this land, and which zone that is. Null: here, or gone. */
export function insideOf(land: Zone, id: number): Inside | null {
  for (const some of INSIDE) for (const q of some(land)) if (q.p.id === id) return q;
  return null;
}
