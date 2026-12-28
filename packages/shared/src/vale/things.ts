import type { RealmId } from '../realm/ids.ts';

/** What tales send people to pick up, burn, or talk to. Where they are: valeThings() in wild.ts. */
export type ValeThingId = 'seed_sack' | 'lost_hen' | 'wolf_snare' | 'fishing_net' | 'powder_keg' | 'moonpetal' | 'egg_sac' | 'stolen_crate' | 'restless_grave'
  | 'buried_sack' | 'shore_lamp' | 'tithe_roll' | 'signal_fire' | 'strongbox' | 'fallen_bird' | 'carters_coat' | 'supper_pot' | 'heavy_net' | 'damp_bracken' | 'pay_bag';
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
  /** A blow does not end it: whoever does this means to go on. */
  steady?: true;
}
const thing = (id: ValeThingId, name: string, verb: string, doing: string, ms = 1500, backMs = 25_000, look?: string): ThingDef => ({ id, name, verb, doing, ms, backMs, ...(look ? { look } : {}) });
export const VALE_THINGS: Readonly<Record<ValeThingId, ThingDef>> = {
  seed_sack: thing('seed_sack', 'Seed Sack', 'Pick up the seed sack', 'Picking up'), lost_hen: thing('lost_hen', 'Runaway Hen', 'Catch the hen', 'Catching the hen', 1200), wolf_snare: thing('wolf_snare', 'Sprung Snare', 'Reset the snare', 'Resetting the snare', 2000),
  fishing_net: thing('fishing_net', 'Tangled Net', 'Haul in the net', 'Hauling in', 2000), powder_keg: thing('powder_keg', 'Powder Keg', 'Soak the powder', 'Soaking the powder', 2200), moonpetal: thing('moonpetal', 'Moonpetal', 'Gather the moonpetal', 'Gathering', 1500),
  egg_sac: thing('egg_sac', 'Spider Eggs', 'Burn the eggs', 'Burning the eggs', 1800), stolen_crate: thing('stolen_crate', 'Stolen Crate', 'Take back the goods', 'Opening the crate', 1800), restless_grave: thing('restless_grave', 'Restless Grave', 'Say the words', 'Saying the words', 2500),
  buried_sack: thing('buried_sack', 'Sack Under Brambles', 'Feel whether it is dry', 'Feeling about in the brambles', 1800, 25_000, 'seed_sack'), shore_lamp: thing('shore_lamp', 'Shore Lamp', 'Light the lamp', 'Trimming the wick', 1800, 25_000, 'ember_brazier'),
  tithe_roll: thing('tithe_roll', 'The Tithe Roll', 'Change a line in it', 'Writing in somebody else\'s hand', 2600, 12_000, 'fixture_book'), signal_fire: thing('signal_fire', 'Signal Fire', 'Kick it out', 'Kicking it out', 2400, 90_000, 'ember_brazier'),
  fallen_bird: thing('fallen_bird', 'Small White Bundle', 'Cut the thread', 'Cutting it open, gently', 2000, 20_000, 'egg_sac'),
  carters_coat: thing('carters_coat', 'A Coat, With Somebody Under It', 'Lay stones over him', 'Carrying stones', 3000, 12_000, 'lying_coat'),
  supper_pot: thing('supper_pot', 'The Cook\'s Pot', 'Bang on it', 'Banging on the pot', 2200, 12_000, 'cook_pot'),
  heavy_net: thing('heavy_net', 'A Heavy Net', 'Cut it open', 'Cutting, away from the eyes', 3000, 12_000, 'fishing_net'),
  damp_bracken: thing('damp_bracken', 'Damp Bracken', 'Take an armful', 'Picking the wet ones', 1600, 20_000),
  pay_bag: thing('pay_bag', 'The Pay', 'Help him sit on it', 'Making room on the bag', 2400, 12_000, 'seed_sack'),
  strongbox: thing('strongbox', 'The Paymaster\'s Box', 'Take the receipts', 'Going through the papers', 2600, 12_000, 'storehouse_chest'),
};
