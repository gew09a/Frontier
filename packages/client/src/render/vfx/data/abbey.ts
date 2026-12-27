import { ABBEY_ABILITIES } from '@frontier/shared';
import { fxMadeOf, floodCrest, type Stuff } from './stuff.ts';
import type { AbilityFx } from './types.ts';

/** Effects of the Drowned Abbey: everything there is water, ink, tallow or cold bell light. */
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_sodden_swing: 'water', e_cold_hands: 'water', e_low_chant: 'bell', e_drag_under: 'water', e_lurker_leap: 'water', e_ink_blot: 'ink', e_margin_note: 'paper', e_vigil: 'tallow', e_wick_spit: 'tallow', e_warden_slam: 'stone', e_warden_ring: 'stone', e_answer_bell: 'bell',
  e_belly_flop: 'water', e_tail_sweep: 'silt', e_silt_spit: 'silt', e_undertow: 'water', e_ink_rain: 'ink', e_read_name: 'paper', e_quill_cut: 'ink', e_open_throat: 'bell', e_hymn: 'bell', e_sour_note: 'bell', e_choir_note: 'bell',
  e_stave_in: 'stone', e_last_orders: 'wine', e_corked: 'wine', e_good_year: 'wine', e_crozier: 'bell', e_absolution: 'bell', e_last_rites: 'bell', e_high_water: 'water',
};
const FLOODS: ReadonlySet<string> = new Set(['e_undertow', 'e_high_water']);
export const ABBEY_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(ABBEY_ABILITIES.map((d) => { const s = MADE_OF[d.id] ?? 'water', fx = fxMadeOf(d, s); return [d.id, FLOODS.has(d.id) ? { ...fx, release: floodCrest(s) } : fx]; }));
