import type { Wonder } from './kit.ts';

/** The Riven: what is left of it, and what one holds it by. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const RIFT_WONDERS: Readonly<Record<string, Wonder>> = {
  it_does_not_lie_down: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['cut_hawser', 1, -10, 0, 1.4]] },
  in_case_of_somebody_late: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['window_lantern', 0, -8]] },
  the_tenth_is_across: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['stopped_street', 2, -8.1, 0, 1.1]] },
  light_under_the_door: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['bedroom_stair', 0, -8]] },
  still_falling: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['hung_stones', 0, -10]] },
  number_four_is_quiet: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['grown_frame', 0, -9]] },
  not_to_be_interrupted: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['high_bench', -1, -9]] },
  and_no_wind: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['leaning_tree', -4, -8.6, 0, 1.4]] },
  better_on_the_right: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['left_half', -1.6, -9]] },
  how_much_one_has: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['farm_wheel', 0, -10.6, 1.1, 1.4]] },
  since_breakfast: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['long_level', 0, -9.8, 0, 1.4]] },
  hot_says_the_one: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['two_taps', 0, -11.4, 0, 1.4]] },
  waiting_for_the_tide: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['stranded_buoy', 0, -9.5, 0, 1.15]] },
  locked_all_the_same: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['bent_key', 0, -8]] },
  where_they_meet: { floor: [[0, 0, 5, 0.24], [0, -9, 3, 0.2], ...way(7, 31)], pieces: () => [['hot_and_wet', 0, -9.8, 0, 1.4]] },
  one_could_hear_a_pin: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['stopped_metronome', 0, -9.6, 0, 1.2]] },
  all_forty_are_tight: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 3.2)], pieces: () => [['forty_ropes', 0, -9]] },
  what_about: { floor: [[0, 1, 5, 0.24], ...way(8, 31, 3.2)], pieces: () => [['nose_to_nose', 0, -10]] },
};
