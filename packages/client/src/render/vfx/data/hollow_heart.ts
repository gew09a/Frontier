import { HEART_ABILITIES } from '@frontier/shared';
import { floodCrest, fxMadeOf, type Stuff } from './stuff.ts';
import type { AbilityFx } from './types.ts';

/** Effects of the Hollow Heart: iron, chips and burning oil with the Company; amber; powder and wood; wind under a door; and at the end nothing one could see by. */
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_brace_and_bit: 'iron', e_hot_rag: 'oil', e_mind_the_barrel: 'wood', e_bung_starter: 'wood', e_naked_flame: 'oil', e_wick_ends: 'oil', e_right_through: 'iron', e_company_bolt: 'iron', e_sets_fast: 'amber', e_slop_over: 'amber', e_tick: 'powder', e_bore_through: 'wood', e_draught: 'wind', e_bend_back: 'tallow', e_half_dark: 'dark', e_snuff: 'dark',
  e_long_bit: 'iron', e_quarter_turn: 'iron', e_all_hands: 'oil', e_health_and_safety: 'oil', e_heave: 'amber', e_gobs: 'amber', e_swallow: 'amber', e_keep: 'amber', e_drip_burst: 'amber', e_quarter_past: 'powder', e_shears: 'wood', e_straight_grain: 'wood', e_twelve: 'powder',
  e_lean: 'wood', e_withy_round: 'wood', e_notice_served: 'wood', e_mend_the_door: 'tallow', e_makes_room: 'dark', e_lodgers_supper: 'dark', e_arrears: 'dark', e_last_lamp: 'dark', e_its_side: 'dark', e_lease_is_up: 'dark', e_still_lit: 'amber',
};
export const HEART_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(HEART_ABILITIES.map((d) => { const s = MADE_OF[d.id] ?? 'wood', fx = fxMadeOf(d, s); return [d.id, d.id === 'e_twelve' ? { ...fx, release: floodCrest(s) } : fx]; }));
