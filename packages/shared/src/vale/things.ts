import type { RealmId } from '../realm/ids.ts';

/** What tales send people to pick up, burn, or talk to. Where they are: valeThings() in wild.ts. */
export type ValeThingId = 'seed_sack' | 'lost_hen' | 'wolf_snare' | 'fishing_net' | 'powder_keg' | 'moonpetal' | 'egg_sac' | 'stolen_crate' | 'restless_grave';
/** Those of the regions included (see realm/tables.ts). */
export type ThingId = ValeThingId | RealmId;
export interface ThingDef {
  id: ThingId;
  name: string;
  /** On the key prompt. */
  verb: string;
  /** Over the bar while it lasts. */
  doing: string;
  ms: number;
  /** Until it is there again for the next one. */
  backMs: number;
  /** Its body in the character registry. Left out: the one named like the thing itself. */
  look?: string;
}
const thing = (id: ValeThingId, name: string, verb: string, doing: string, ms = 1500, backMs = 25_000): ThingDef => ({ id, name, verb, doing, ms, backMs });
export const VALE_THINGS: Readonly<Record<ValeThingId, ThingDef>> = {
  seed_sack: thing('seed_sack', 'Seed Sack', 'Pick up the seed sack', 'Picking up'), lost_hen: thing('lost_hen', 'Runaway Hen', 'Catch the hen', 'Catching the hen', 1200), wolf_snare: thing('wolf_snare', 'Sprung Snare', 'Reset the snare', 'Resetting the snare', 2000),
  fishing_net: thing('fishing_net', 'Tangled Net', 'Haul in the net', 'Hauling in', 2000), powder_keg: thing('powder_keg', 'Powder Keg', 'Soak the powder', 'Soaking the powder', 2200), moonpetal: thing('moonpetal', 'Moonpetal', 'Gather the moonpetal', 'Gathering', 1500),
  egg_sac: thing('egg_sac', 'Spider Eggs', 'Burn the eggs', 'Burning the eggs', 1800), stolen_crate: thing('stolen_crate', 'Stolen Crate', 'Take back the goods', 'Opening the crate', 1800), restless_grave: thing('restless_grave', 'Restless Grave', 'Say the words', 'Saying the words', 2500),
};
