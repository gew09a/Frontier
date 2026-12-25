import type { AbilitySound } from './table.ts';

/** The Drowned Abbey: water, wet stone, cold light, and paper that should have stopped moving. */
export const ABBEY_SOUNDS: Readonly<Record<string, AbilitySound>> = {
  e_sodden_swing: { castOnce: 'bone_creak', land: 'mudwave' }, e_cold_hands: { castOnce: 'bone_creak', land: 'ice_hit' }, e_low_chant: { castLoop: 'grave_cast', release: 'grave_release', hit: 'grave_hit' }, e_drag_under: { castLoop: 'brine_cast', land: 'grasp' },
  e_lurker_leap: { castLoop: 'brine_cast', land: 'splat' }, e_ink_blot: { castLoop: 'shadow_cast', land: 'splat' }, e_margin_note: { castLoop: 'shadow_cast', release: 'arrow_air', hit: 'arcane_tap_hit' }, e_vigil: { castLoop: 'fire_cast', release: 'fire_release' }, e_wick_spit: { castLoop: 'fire_cast', land: 'wax_hit' },
  e_warden_slam: { castOnce: 'bear_wind', land: 'slam' }, e_warden_ring: { castOnce: 'king_charge', land: 'boulder_hit' }, e_answer_bell: { castOnce: 'bone_creak', land: 'sabre_rush' },
  e_belly_flop: { castOnce: 'mud_gather', land: 'pounce_land' }, e_tail_sweep: { castOnce: 'mud_gather', land: 'mudwave' }, e_silt_spit: { castOnce: 'mud_gather', land: 'geyser' }, e_undertow: { castLoop: 'brine_cast', release: 'mudwave', after: ['geyser', 0.15] },
  e_ink_rain: { castLoop: 'shadow_cast', land: 'splat' }, e_read_name: { castLoop: 'grave_cast', release: 'dread_release', hit: 'dread_hit' }, e_quill_cut: { castOnce: 'sabre_draw', land: 'pierce' },
  e_open_throat: { castLoop: 'grave_cast', land: 'howl' }, e_hymn: { castLoop: 'heal_cast', release: 'heal' }, e_sour_note: { castLoop: 'grave_cast', release: 'grave_release', hit: 'grave_hit' }, e_choir_note: { castLoop: 'heal_cast' },
  e_stave_in: { castOnce: 'bear_wind', land: 'slam' }, e_last_orders: { castOnce: 'bear_wind', land: 'charge' }, e_corked: { castOnce: 'bear_wind', land: 'splat' }, e_good_year: { castLoop: 'heal_cast', release: 'drink' },
  e_crozier: { castOnce: 'bone_creak', land: 'bone_cleave' }, e_absolution: { castLoop: 'heal_cast', land: 'meteor_hit' }, e_last_rites: { castLoop: 'grave_cast', release: 'dread_release', hit: 'dread_hit' }, e_high_water: { castLoop: 'brine_cast', release: 'mudwave', after: ['geyser', 0.1] },
};
