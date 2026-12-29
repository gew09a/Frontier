import type { Did } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import type { Zone } from '../../../sim/zone.ts';

/** Whoever wants to hear of everything somebody does (did.ts): quests that count it (tales/part.ts). A leaf, because all of these load in a circle. */
export const ON_DID: ((zone: Zone, p: PlayerEntity, what: Did, which: string | undefined, n: number) => void)[] = [];
