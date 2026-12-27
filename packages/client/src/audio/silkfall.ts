import type { AbilitySound } from './table.ts';

/** Silkfall: cloth, shears and water. Whatever is not here sounds like what it was made from (`like`). */
export const SILK_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  e_silk_lift: { castOnce: 'bear_wind', land: 'slam' }, e_silk_curtain: { castOnce: 'web_spin', land: 'blade_sweep' }, e_silk_hem: { castOnce: 'bone_creak', land: 'blade_sweep' },
  e_eight_eyes: { castOnce: 'bear_wind', land: 'blade_sweep' }, e_unwind: { castOnce: 'bear_wind', land: 'slam' }, e_loose_thread: { castOnce: 'bone_creak', land: 'charge' },
  e_two_inches: { castOnce: 'bone_creak', land: 'blade_sweep' }, e_both_blades: { castOnce: 'king_charge', land: 'blade_sweep' }, e_first_incision: { castOnce: 'king_charge', land: 'blade_sweep' },
  e_loose_end: { castOnce: 'web_spin', land: 'slam' }, e_visiting_over: { castOnce: 'mud_gather', land: 'slam' }, e_turn_over: { castOnce: 'king_charge', land: 'boulder_hit' }, e_firm_hand: { castOnce: 'king_charge', land: 'slam' },
};
