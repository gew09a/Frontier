import type { DungeonId } from '../../packages/shared/src/index.ts';

/** The way through a dungeon for whoever plays it by script. `?`: worth a look, but not on the way. */
export const ROUTES: Readonly<Record<DungeonId, readonly string[]>> = {
  drowned_abbey: [
    'pack:parlour_1', 'pack:parlour_2', 'pack:walk_south', 'pack:walk_round', 'pack:walk_east', '?pack:supper_1', '?pack:supper_2', '?pack:high_table', '?use:spit', '?pack:cellar_rats', '?boss:cellarer', 'boss:gudgeon',
    'pack:stair_top', 'pack:copyists', 'pack:rubricators', 'boss:scrivener',
    'pack:rim_east', 'pack:rim_south', '?pack:choir_guard', 'pack:aisle_west', 'pack:aisle_east', 'boss:precentor', 'use:great_bar',
    'pack:ossuary_1', 'pack:ossuary_2', 'pack:wheel_guard', 'use:wheel_crypt', 'pack:rest_walk', 'pack:rest_west', 'pack:rest_guard', 'use:wheel_bell', 'boss:abbot',
  ],
  hollow_heart: [
    'pack:tap_1', 'pack:tap_2', '?pack:bunk_1', 'pack:tap_3', 'boss:ames', 'pack:spill', 'boss:vat', 'use:spigot',
    'pack:ring_1', '?use:warm_patch', '?pack:window', 'pack:ring_2', 'pack:ring_3', 'boss:deathwatch', 'pack:under_door', '?pack:lost_shift', '?use:hatch', 'boss:stayed', 'boss:subtenant',
  ],
};

/** Every boss, and the room one waits in before the fight. Only these are played by `bosses`. */
export const BEFORE: Readonly<Record<DungeonId, Readonly<Record<string, string>>>> = {
  drowned_abbey: { gudgeon: 'cloister', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'cellar_stair', abbot: 'tombs' },
  hollow_heart: { ames: 'hose_way', vat: 'pump_stair', deathwatch: 'rings', stayed: 'sill_stair', subtenant: 'threshold' },
};
