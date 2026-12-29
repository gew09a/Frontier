import type { Council, OrderRecord } from '@frontier/shared/frontline';
import type { Zone } from '../../../sim/zone.ts';
import type { FrontWar } from '../war/state.ts';

/** The game master while the server runs: the council's own state (shared/src/frontline/master), and what of it is not written down yet. */
export interface Cabinet {
  zone: Zone; f: FrontWar; c: Council;
  stepAt: number; /** The war's clock when it was last looked at. */ lastAt: number; changed: Set<string>; told: string; tellAt: number;
  /** Who lies there, so that he is counted once; and who has had a bounty, by order: kept as long as the server runs. */ dead: Set<number>; paid: Map<string, Set<string>>;
  /** Whether he looks at things by himself: only where there is a desk to answer at. */ alone: boolean;
}
const all = new WeakMap<Zone, Cabinet>();
export const cabinetIn = (zone: Zone): Cabinet | undefined => all.get(zone);
export const setCabinet = (zone: Zone, k: Cabinet): void => { all.set(zone, k); };
export const recordOf = (k: Cabinet, id: string): OrderRecord | undefined => k.c.orders.find((o) => o.id === id);
