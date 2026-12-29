import type { PlayerEntity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';

/** Whoever makes something of a camp out of a pack (frontline/wild/camp.ts) puts himself in here. A leaf: purse.ts is loaded before all of it, and by way of the fight it loads whoever wants to be in this list. */
export const ON_PITCH: ((zone: Zone, p: PlayerEntity) => void)[] = [];
