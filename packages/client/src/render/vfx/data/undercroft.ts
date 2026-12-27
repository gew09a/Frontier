import { UNDERCROFT_ABILITIES } from '@frontier/shared';
import { fxMadeOf, type Stuff } from './stuff.ts';
import type { AbilityFx } from './types.ts';

/** Effects of the Old Undercroft: paper and polite steel upstairs, lamp oil and wax where the wicks are cut, and for the rest whatever is left when a light has been put out. */
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_this_way_please: 'iron', e_not_in_those_shoes: 'iron', e_from_the_top: 'paper', e_clears_throat: 'paper', e_drops_it: 'oil', e_dinner_gong: 'stone', e_second_sitting: 'stone', e_somebody_knocks: 'dark', e_do_you_know_me: 'dark', e_wet_wick: 'ink', e_burns_low: 'tallow',
  e_hatpin: 'iron', e_umbrella_stand: 'iron', e_your_things_please: 'paper', e_two_queues: 'paper', e_wrong_queue: 'paper', e_those_against: 'dark', e_all_in_favour: 'dark', e_abstentions: 'dark', e_point_of_view: 'paper',
  e_trim: 'oil', e_hot_wax: 'tallow', e_wick_and_all: 'oil', e_snuffing: 'dark', e_hanging_there: 'paper', e_says_no: 'dark', e_strike_out: 'ink', e_read_out: 'paper', e_take_it_down: 'ink', e_filed: 'ink', e_the_whole_row: 'wood',
  e_order_order: 'dark', e_through_the_chair: 'dark', e_matters_arising: 'paper', e_motion_to_forget: 'dark', e_point_of_order: 'paper', e_out_of_order: 'paper', e_adjourned: 'dark',
};
export const UNDERCROFT_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(UNDERCROFT_ABILITIES.map((d) => [d.id, fxMadeOf(d, MADE_OF[d.id] ?? 'dark')]));
