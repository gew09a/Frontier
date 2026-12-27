import type { DungeonId } from '../../packages/shared/src/index.ts';

/** The way through a dungeon for whoever plays it by script. `?`: worth a look, but not on the way. */
export const ROUTES: Readonly<Record<DungeonId, readonly string[]>> = {
  stormglass_light: ['pack:doormat', 'pack:washing_day', 'pack:open_window', 'pack:top_shelf', 'boss:little_nan', 'pack:two_pints', 'pack:half_a_pint', 'boss:long_wednesday', 'pack:at_table', '?boss:gale_cut', 'pack:one_dozen', 'pack:to_be_called_for', 'pack:five_seconds', 'pack:spare_lenses', 'boss:hollis', 'boss:rowan_night'],
  drowned_abbey: [
    'pack:parlour_1', 'pack:parlour_2', 'pack:walk_south', 'pack:walk_round', 'pack:walk_east', '?pack:supper_1', '?pack:supper_2', '?pack:high_table', '?use:spit', '?pack:cellar_rats', '?boss:cellarer', 'boss:gudgeon',
    'pack:stair_top', 'pack:copyists', 'pack:rubricators', 'boss:scrivener',
    'pack:rim_east', 'pack:rim_south', '?pack:choir_guard', 'pack:aisle_west', 'pack:aisle_east', 'boss:precentor', 'use:great_bar',
    'pack:ossuary_1', 'pack:ossuary_2', 'pack:wheel_guard', 'use:wheel_crypt', 'pack:rest_walk', 'pack:rest_west', 'pack:rest_guard', 'use:wheel_bell', 'boss:abbot',
  ],
  undercroft: [
    'boss:pym', 'pack:soup', '?pack:high_table', 'pack:fish', 'pack:walk_south', 'pack:walk_east', '?pack:walk_north', 'boss:unanimous', 'use:nine_keys',
    'pack:row_east', 'pack:row_middle', 'pack:row_west', '?use:crooked_rack', 'boss:sear', '?use:waiter_rope', 'boss:minutes', 'pack:last_reading', 'boss:the_chair',
  ],
  griffon_shaft: [
    'pack:adit_1', 'pack:lamp_1', '?pack:lamp_2', 'pack:road_1', '?pack:yard_1', '?pack:yard_2', '?boss:night_shift', '?use:worn_door', 'boss:cageman', 'use:cord_low', 'ride:cage:top',
    'pack:crib_1', 'pack:crib_2', 'pack:road_2', 'boss:the_load', 'pack:manway_1', 'pack:gas_1', '?pack:gas_2', 'boss:canary', 'pack:chimney_1', 'boss:mother_of_nine',
  ],
  hollow_heart: [
    'pack:tap_1', 'pack:tap_2', '?pack:bunk_1', 'pack:tap_3', 'boss:ames', 'pack:spill', 'boss:vat', 'use:spigot',
    'pack:ring_1', '?use:warm_patch', '?pack:window', 'pack:ring_2', 'pack:ring_3', 'boss:deathwatch', 'pack:under_door', '?pack:lost_shift', '?use:hatch', 'boss:stayed', 'boss:subtenant',
  ],
  sunken_mill: [
    'pack:tally_door', 'pack:tally_desks', 'boss:weigher', 'pack:store_carry', 'pack:store_rope', 'pack:store_bins', 'boss:hoistman', 'pack:bolters', 'pack:dresser', 'boss:old_grist',
    'pack:walk_steps', 'pack:walk_end', '?boss:wheelbound', '?use:wheel_sluice', 'pack:race_walk', 'pack:race_bend', 'pack:stone_guard', 'boss:miller',
  ],
};

/** Every boss, and the room one waits in before the fight. Only these are played by `bosses`. */
export const BEFORE: Readonly<Record<DungeonId, Readonly<Record<string, string>>>> = {
  stormglass_light: { little_nan: 'nan_stair', long_wednesday: 'wednesday_way', gale_cut: 'bottle_way', hollis: 'lamp_stair', rowan_night: 'gallery_stair' },
  drowned_abbey: { gudgeon: 'parlour', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'cellar_stair', abbot: 'tombs' },
  sunken_mill: { weigher: 'loft_way', hoistman: 'shaft_way', old_grist: 'meal_way', wheelbound: 'pit_way', miller: 'eye' },
  undercroft: { pym: 'lychdoor', unanimous: 'cloister', sear: 'shelves', minutes: 'records', the_chair: 'last_stair' },
  griffon_shaft: { cageman: 'main_road', night_shift: 'timber_yard', the_load: 'roadway', canary: 'gas_road', mother_of_nine: 'chimney' },
  hollow_heart: { ames: 'hose_way', vat: 'pump_stair', deathwatch: 'rings', stayed: 'sill_stair', subtenant: 'threshold' },
};
