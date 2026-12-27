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
  silkfall: ['pack:front_desk', 'pack:next_please', 'pack:sit_here', 'pack:or_there', 'boss:night_sister', 'pack:folding', 'boss:litter', 'pack:scrub', 'boss:surgeon', 'pack:sun_walk', 'pack:sun_porter', '?boss:long_patient', 'pack:tea_break', 'pack:office_door', 'boss:matron'],
  sunken_mill: [
    'pack:tally_door', 'pack:tally_desks', 'boss:weigher', 'pack:store_carry', 'pack:store_rope', 'pack:store_bins', 'boss:hoistman', 'pack:bolters', 'pack:dresser', 'boss:old_grist',
    'pack:walk_steps', 'pack:walk_end', '?boss:wheelbound', '?use:wheel_sluice', 'pack:race_walk', 'pack:race_bend', 'pack:stone_guard', 'boss:miller',
  ],
  wreckers_deep: ['pack:soup_queue', 'pack:false_lights', 'pack:halcyon_aft', 'pack:halcyon_fore', 'boss:figurehead', 'pack:port_side', 'pack:keel_end', 'pack:overseer', '?use:long_chain', 'boss:press_gang', '?boss:purser', 'pack:bilge', 'pack:cable_end', 'boss:bower', 'pack:boilers', 'pack:caulkers', 'pack:ladies_watch', 'pack:last_watch', 'boss:captain_thrice'],
};

/** Every boss, and the room one waits in before the fight. Only these are played by `bosses`. */
export const BEFORE: Readonly<Record<DungeonId, Readonly<Record<string, string>>>> = {
  stormglass_light: { little_nan: 'nan_stair', long_wednesday: 'wednesday_way', gale_cut: 'bottle_way', hollis: 'lamp_stair', rowan_night: 'gallery_stair' },
  drowned_abbey: { gudgeon: 'parlour', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'cellar_stair', abbot: 'tombs' },
  silkfall: { night_sister: 'ward_way', litter: 'loft_stair', surgeon: 'theatre_way', long_patient: 'bay_way', matron: 'office_way' },
  sunken_mill: { weigher: 'loft_way', hoistman: 'shaft_way', old_grist: 'meal_way', wheelbound: 'pit_way', miller: 'eye' },
  wreckers_deep: { figurehead: 'plank', press_gang: 'hold_way', purser: 'pay_way', bower: 'dock_way', captain_thrice: 'last_way' },
};
