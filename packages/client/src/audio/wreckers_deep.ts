import type { AbilitySound } from './table.ts';

/** Wreckers' Deep: mallets, timber and chain. Whatever is not here sounds like what it was made from (`like`). */
export const WRECK_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  e_wreck_mallet: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_wreck_line: { castOnce: 'bone_creak', land: 'blade_sweep' }, e_wreck_shot: { castOnce: 'bone_creak', land: 'boulder_hit' }, e_wreck_stamp: { castOnce: 'bear_wind', land: 'slam' }, e_wreck_rope_end: { castOnce: 'bear_wind', land: 'blade_sweep' },
  e_lady_bough: { castOnce: 'bone_creak', land: 'blade_sweep' }, e_lady_splinters: { castOnce: 'bone_creak', land: 'boulder_hit' }, e_gang_hook: { castOnce: 'king_charge', land: 'blade_sweep' }, e_gang_cudgel: { castOnce: 'bear_wind', land: 'slam' }, e_gang_turn: { castOnce: 'dread_charge', land: 'boulder_hit' }, e_gang_net: { castOnce: 'barrel_roll', land: 'boulder_hit' },
  e_bower_way: { castOnce: 'king_charge', land: 'charge' }, e_bower_claw: { castOnce: 'bear_wind', land: 'boulder_hit' }, e_purser_shot: { castOnce: 'bone_creak', land: 'boulder_hit' }, e_purser_box: { castOnce: 'bear_wind', land: 'slam' }, e_purser_fine: { castOnce: 'dread_charge', land: 'slam' },
  e_thrice_rush: { castOnce: 'king_charge', land: 'charge' }, e_thrice_sabre: { castOnce: 'king_charge', land: 'blade_sweep' },
};
