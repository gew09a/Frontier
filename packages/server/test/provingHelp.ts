import type { PlayerEntity } from '../src/sim/entities.ts';
import { die } from '../src/sim/combat/death.ts';
import type { Zone } from '../src/sim/zone.ts';

/** The last blow of a long fight. */
export function hurt(zone: Zone, by: PlayerEntity, who: PlayerEntity): void { die(zone, who, by.id); }
