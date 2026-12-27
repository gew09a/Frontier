import type { AbilitySound } from './table.ts';

/** The Stormglass Light: wind, thunder and a boat hook. Whatever is not here sounds like what it was made from (`like`). */
export const GALE_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  e_gale_spark: { castOnce: 'bone_creak', land: 'charge' }, e_gale_stones: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_gale_clap: { castOnce: 'bear_wind', land: 'slam' }, e_gale_miles: { castOnce: 'bear_wind', land: 'slam' },
  e_nan_skirts: { castOnce: 'bear_wind', land: 'blade_sweep' }, e_wet_sleeve: { castOnce: 'bear_wind', land: 'blade_sweep' }, e_cut_across: { castOnce: 'bone_creak', land: 'charge' },
  e_boat_hook: { castOnce: 'king_charge', land: 'blade_sweep' }, e_south_west: { castOnce: 'king_charge', land: 'slam' }, e_over_the_bar: { castOnce: 'bear_wind', land: 'charge' }, e_rowan_bolt: { castOnce: 'king_charge', land: 'boulder_hit' },
};
