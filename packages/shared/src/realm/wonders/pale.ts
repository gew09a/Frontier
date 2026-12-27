import type { Wonder } from './kit.ts';

/** The Pale Waste: the top of what lies underneath. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const PALE_WONDERS: Readonly<Record<string, Wonder>> = {
  still_labelled: { floor: [[0, -2, 5, 0.2], ...way(5, 32)], pieces: () => [['glass_ridge', 0, -10.4, 0, 1.4]] },
  one_of_them_is_warm: { floor: [[0, -2, 5, 0.24], ...way(5, 31)], pieces: () => [['warm_chimney', 0, -8.6, 0, 1.4]] },
  as_far_as_the_windows: { floor: [[0, 0, 5, 0.24], ...way(7, 32)], pieces: () => [['coach_hook', 0, -9.3, 0.4, 1.4]] },
  who_goes_there: { floor: way(-14, 34, 3, 0.3), pieces: () => [['gate_tower', -6.4, -8, 0.2, 1, 0], ['gate_tower', 6.4, -8, -0.2, 1, 1]] },
  best_not_to_look: { floor: [[0, 0, 5, 0.24], ...way(7, 32)], pieces: () => [['candle_dormer', 0, -10.2, 0, 1.4]] },
  number_206: { floor: [[0, 0, 5, 0.3], ...way(7, 32)], pieces: () => [['shaft_derrick', 0, -8]] },
  wipe_your_feet: { floor: [[0, -3, 6, 0.24], ...way(5, 33)], pieces: () => [['family_door', 0, -11.3, 0, 1.1]] },
  went_on_a_tuesday: { floor: [[0, -1, 5, 0.24], ...way(6, 32)], pieces: () => [['half_house', 0, -9.8, 0, 1.3]] },
  it_has_not_been_rung: { floor: [[0, -1, 5, 0.24], ...way(6, 32)], pieces: () => [['wrapped_bell', 0, -8.9, 0, 1.4]] },
  the_first_evening: { floor: [[0, -3, 6, 0.2], ...way(5, 33)], pieces: () => [['year_wall', 0, -12]] },
  nobody_has_sat_down: { floor: [[0, -2, 6, 0.24], ...way(6, 33)], pieces: () => [['court_spire', 0, -10]] },
  all_aboard: { floor: [[3, -1, 6, 0.24], ...way(6, 33)], pieces: () => [['homeward', 0, -9.4, 0.7]] },
  being_him: { floor: [[0, -2, 5, 0.2], ...way(6, 32)], pieces: () => [['leaning_graves', 0, -9.5, 0, 1.4]] },
  all_different: { floor: [[0, -2, 5, 0.24], ...way(6, 33)], pieces: () => [['chair_tower', 0, -10]] },
  she_got_out_here: { floor: [[0, 0, 5, 0.2], ...way(7, 31)], pieces: () => [['ladys_coach', 0, -8, 0, 1.4]] },
  which_nut: { floor: [[0, -1, 5, 0.24], ...way(6, 32)], pieces: () => [['nutcracker', 0, -9.2, 0, 1.15]] },
};
