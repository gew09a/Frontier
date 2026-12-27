import { SHAFT_ABILITIES } from '@frontier/shared';
import { fxMadeOf, type Stuff } from './stuff.ts';
import type { AbilityFx } from './types.ts';

/** Effects of Griffon Shaft: iron, lamp oil and slate below; wind and feathers above; and a bell. */
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_mattock: 'iron', e_undermine: 'stone', e_short_fuse: 'oil', e_rolls_one: 'oil', e_all_at_once: 'dark', e_too_high_to_hear: 'wind', e_clocks_you_in: 'iron', e_docks_an_hour: 'iron', e_sits_on_it: 'stone', e_sheds: 'stone', e_down_the_wind: 'wind', e_second_verse: 'paper', e_tries_a_stoop: 'wind', e_all_elbows: 'wind',
  e_loose_rope: 'iron', e_buffers: 'iron', e_short_measure: 'stone', e_one_bell: 'bell', e_two_bells: 'iron', e_three_bells: 'water', e_double_hander: 'iron', e_out_of_my_way: 'wood', e_pocketful: 'oil', e_big_one: 'oil',
  e_settling: 'stone', e_overburden: 'stone', e_tips_itself: 'stone', e_loose_stone: 'stone', e_peck: 'amber', e_bar_to_bar: 'amber', e_seed_husks: 'powder', e_high_c: 'amber',
  e_beat_of_wings: 'wind', e_the_stoop: 'wind', e_turns_on_the_spot: 'wind', e_picks_one: 'wind', e_lets_go: 'wind',
};
export const SHAFT_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(SHAFT_ABILITIES.map((d) => [d.id, fxMadeOf(d, MADE_OF[d.id] ?? 'stone')]));
