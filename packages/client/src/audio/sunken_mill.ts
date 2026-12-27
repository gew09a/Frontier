import { MILL_ABILITIES } from '@frontier/shared';
import type { AbilitySound } from './table.ts';

/** The Sunken Mill: sacks, stone on stone, and flour that catches. Whatever is not here sounds like what it was made from (`like`). */
export const MILL_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  e_mill_counterweight: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_mill_carry: { castOnce: 'bear_wind', land: 'charge' }, e_mill_dress: { castOnce: 'king_charge', land: 'slam' },
  e_weights: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_found_light: { castOnce: 'dread_charge', land: 'slam' }, e_beam_swing: { castOnce: 'bone_creak', land: 'blade_sweep' },
  e_loose_bags: { castOnce: 'bear_wind', land: 'slam' }, e_sack_row: { castOnce: 'king_charge', land: 'slam' },
  e_grist_sparks: { castLoop: 'fire_cast', land: 'fire_hit' }, e_white_fire: { castLoop: 'fire_cast', release: 'meteor_hit', after: ['fire_release', 0.12] },
  e_coarse: { castOnce: 'king_charge', land: 'boulder_hit' }, e_middlings: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_upper_stone: { castOnce: 'dread_charge', land: 'slam' },
};
/** For the test: every one of them is an ability there is. */
export const MILL_HEARD: readonly string[] = MILL_ABILITIES.map((a) => a.id);
