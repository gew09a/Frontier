import type { DungeonId } from '../../packages/shared/src/index.ts';

/**
 * The way through a dungeon for whoever plays it by script. `?`: worth a look, but not on the way. `pack:`, `boss:`, `use:` as the dungeon calls them; and for a
 * line somebody has drawn (docs/DUNGEON_WORLDS.md, the careful one and the greedy one) also `go:<x>,<z>[,<tier>]`, `wait:<ms>`, `until:<clock>:<phase>`,
 * (behind a gate that something opens for a while: `go:<x>,<z>,<tier>:<gate>:<what opens it>`, and they go back and do it again if they come too late),
 * and `past:<pack>[:<metres>]`: until that pack, on its round, is so far away. What notices them on the way they fight.
 */
export const ROUTES: Readonly<Record<DungeonId, readonly string[]>> = {
  hall_tally: ['pack:tally_door', 'pack:tally_desks', 'boss:weigher', 'pack:store_carry', 'pack:store_rope', 'pack:store_bins', 'boss:hoistman'],
  hall_hammer: ['pack:bolters', 'pack:dresser', 'boss:old_grist', 'pack:walk_steps', 'pack:walk_end', 'boss:wheelbound'],
  hall_lamp: ['pack:at_table', 'pack:one_dozen', 'pack:to_be_called_for', 'pack:five_seconds', 'pack:spare_lenses', 'boss:hollis', 'boss:rowan_night'],
  stormglass_light: ['pack:doormat', 'pack:washing_day', 'pack:open_window', 'pack:top_shelf', 'boss:little_nan', 'pack:two_pints', 'pack:half_a_pint', 'boss:long_wednesday', 'pack:at_table', '?boss:gale_cut', 'pack:one_dozen', 'pack:to_be_called_for', 'pack:five_seconds', 'pack:spare_lenses', 'boss:hollis', 'boss:rowan_night'],
  // Careful: the terraces one after the other, behind the houses, over the causeway, the long way round to the choir, along the lights.
  drowned_abbey: [
    'go:102.8,118', 'go:60,86', 'go:51,104,hat', 'go:24,127.5', 'pack:pickers', 'pack:carriers', 'go:-17,113.4', 'go:-58,111.4', 'go:-70,97', 'pack:press_gang', 'pack:carters', 'go:-20,98.5', 'go:-12.8,90', 'go:-46,90', 'go:-57,78.6', 'go:-75,69.5', 'pack:toll', 'use:windlass',
    'go:-68,59', 'pack:knockers', 'go:-2,58', 'pack:chandler', 'go:40.8,53', 'pack:harbour_watch', '?boss:cellarer', 'boss:gudgeon',
    'go:80.6,8', 'pack:procession', 'pack:halt', 'go:36.6,-31', 'pack:porters', 'go:12,-51.8', 'pack:sewers', 'pack:walk', 'go:-44,-63.4', 'go:-54,-66', 'go:-54.6,-78', 'go:-68,-78', 'pack:stair_walkers', 'go:-105.6,-88.6', 'pack:hangers_west', 'pack:hangers_east', 'boss:scrivener',
    'go:-70,-89,high', 'pack:watchers', 'go:8,-71.8,high', 'go:39.6,-73.4', 'pack:rim_east', '?pack:choir_guard', 'pack:rim_north', 'go:5,-88.6', 'pack:aisle_north', 'go:4,-79', 'go:-9,-77.4', 'pack:aisle_south', 'boss:precentor', 'use:great_bar',
    'go:-37,-111', 'pack:lamplighters', 'pack:snuffers', 'pack:kneeling', 'pack:sluice_watch', 'go:41.4,-198.6', 'use:wheel_crypt', 'go:38,-182', 'go:66.4,-145', 'pack:rest_walk', 'pack:polishers', 'pack:rest_guard', 'use:wheel_bell', 'boss:abbot',
  ],
  sunken_mill: [
    'pack:tally_door', 'pack:tally_desks', 'boss:weigher', 'pack:store_carry', 'pack:store_rope', 'pack:store_bins', 'boss:hoistman', 'pack:bolters', 'pack:dresser', 'boss:old_grist',
    'pack:walk_steps', 'pack:walk_end', '?boss:wheelbound', '?use:wheel_sluice', 'pack:race_walk', 'pack:race_bend', 'pack:stone_guard', 'boss:miller',
  ],
};

/** The other line, for those who know the place and want it over with: shorter, and nothing on it is small. */
export const GREEDY: Readonly<Partial<Record<DungeonId, readonly string[]>>> = {
  // Straight down over the walls, through the hatch, the cellar and the fireplace, in with the choir at the stroke, along the dark.
  drowned_abbey: [
    'go:102.8,118', 'go:60,86', 'go:51,104,hat', 'go:24,127.5', 'go:4,114', 'go:0,100', 'pack:press_gang', 'pack:carters', 'use:screw', 'go:-54,92', 'go:-62,80', 'go:-80.4,60.4', 'go:-91,19.4,under:vintner_hatch:screw', 'boss:cellarer', 'go:-97.4,-48.6',
    'pack:high_table', 'pack:supper', 'go:-54,-66', 'go:-54.6,-78', 'pack:at_the_door', 'until:bell:go', 'go:-40,-88', 'boss:precentor', 'go:-37,-111', 'go:-22,-136', 'go:22,-144', 'go:50.4,-160.8,boards', 'go:57.8,-181,boards', 'pack:sluice_watch', 'go:41.4,-198.6', 'use:wheel_crypt',
    'go:38,-182', 'go:66.4,-145', 'pack:rest_walk', 'pack:rest_guard', 'use:wheel_bell', 'boss:abbot',
  ],
};

/** Every boss, and the room one waits in before the fight. Only these are played by `bosses`. */
export const BEFORE: Readonly<Record<DungeonId, Readonly<Record<string, string>>>> = {
  hall_tally: { weigher: 'loft_way', hoistman: 'shaft_way' },
  hall_hammer: { old_grist: 'meal_way', wheelbound: 'pit_way' },
  hall_lamp: { hollis: 'lamp_stair', rowan_night: 'gallery_stair' },
  stormglass_light: { little_nan: 'nan_stair', long_wednesday: 'wednesday_way', gale_cut: 'bottle_way', hollis: 'lamp_stair', rowan_night: 'gallery_stair' },
  drowned_abbey: { gudgeon: 'hythe', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'casks', abbot: 'tombs' },
  sunken_mill: { weigher: 'loft_way', hoistman: 'shaft_way', old_grist: 'meal_way', wheelbound: 'pit_way', miller: 'eye' },
};
