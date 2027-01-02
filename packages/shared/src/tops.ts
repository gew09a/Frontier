/**
 * What one can jump over, and stand on: by kind, how much of its footprint's height its top really has. Colliders
 * carry a height that is meant for arrows and eyes (h below 1.6 hides nobody: posts, lamps and carts say 1.5 whatever
 * they are); this is meant for feet. Whatever is not in here is shut however high one jumps: houses, palisades,
 * trees, town walls, gates, deep water. Measured against the models by scripts/sense/tops.ts; run it after a change.
 */
type Shares = Readonly<Record<string, number>>;

/** Level on top, or as good as. */
const LEVEL: Shares = {
  // Streets and yards
  cart: 0.95, barrels: 1, crates: 0.95, hedge: 1, tavern_table: 0.95, long_table: 0.97, tree_ring: 0.8, bench: 0.9, low_wall: 0.8, campfire: 0.85, stall_table: 1,
  // Fences, walls that somebody has given up on
  fence: 0.92, iron_fence: 0.95, queue_rail: 0.95, fold_wall: 1, ruin_wall: 1.03, barricade: 0.85, horse_line: 0.9, shield_rail: 1, candle_boats: 0.9, host_stakes: 0.85, host_palisade_burnt: 0.85,
  // Work
  log_pile: 0.85, ore_cart: 1.1, skep: 1.07, coal_sacks: 1, cord_wood: 1.06, chest_stack: 1.03, cut_stones: 1.2, gravestone: 0.95,
  front_drum: 1, host_scaffold: 1, host_wagon: 1.1, host_pots: 0.85, host_dump: 0.65, host_hearth_out: 0.6, host_engine_burnt: 0.75,
  // The front (the owner, 2 January: what looks as if one could jump it has to be jumped). Our own line, low works of both sides; its logs just so, palisades of camps and towns and platforms stay shut
  ours_bank: 1, ours_baskets: 1, ours_wagon: 1.13, ours_abatis: 0.85, ours_sacks: 0.96, ours_stores: 0.93, ours_spikes: 0.77, ours_pale: 0.78, field_stakes: 0.7, field_barricade: 1, field_cart: 1.13, field_stumps: 1.15, vhar_stakes: 0.55, refuge_saw: 0.98, refuge_saved: 0.9,
  // Finds
  f_cairn: 0.85, f_ribs: 0.5, f_strongbox: 0.8, f_lookout: 0.6, f_page: 0.8, f_grave: 0.95, f_bottle: 0.65, f_basin: 0.7, f_nest: 0.75, f_ore: 0.95, f_fruit: 0.95, f_dice: 1.08,
  // Stones of the abbey, of the dead, of the jungle
  abbey_tomb: 1, fallen_bell: 1.1, altar_stone: 0.91, tomb: 1, sarcophagus: 1, altar: 0.95, statue_broken: 0.97, font: 1,
  // Dead wood
  log: 0.9, stump: 1,
  // Furniture under the abbey. Rails stay shut: they stand where it goes down.
  table: 0.96, desk: 0.85, shelf_low: 1, pew: 1.05, barrel: 0.95, crate: 0.95, boat: 0.8,
};
/** Round, and lower towards the rim: one gets up at the side, and runs down on the other. */
const ROUND: Shares = {
  boulder: 0.85, snowrock: 0.8, vertebra: 0.75, coral: 0.8, rubble: 0.78, rubble_big: 0.8, bone_heap: 0.7, haystack: 1.25, loot_pile: 0.75, apple_heap: 1, tithe_heap: 1, drawn_clamp: 1, basket_heap: 1.05, host_slag: 1.15, f_mound: 0.8,
};

export const topShare = (tag: string): number | undefined => LEVEL[tag] ?? ROUND[tag];
export const isRound = (tag: string | undefined): boolean => tag !== undefined && tag in ROUND;
/** How far beyond its footprint a round thing would come down to the ground: at the rim it still is about half as high. */
export const ROUND_OUT = 1.15;
