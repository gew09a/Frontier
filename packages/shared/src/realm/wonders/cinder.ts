import type { Wonder } from './kit.ts';

/** The Cinderlands: what has been put up while one waits for her. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const CINDER_WONDERS: Readonly<Record<string, Wonder>> = {
  fingers_and_falls: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['depth_post', 0, -8]] },
  on_three_stools: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['light_boulder', 0, -10.3, 0, 1.4]] },
  found_its_feet: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['slag_sitter', 0, -11.3, 0, 1.3]] },
  what_the_bowls_are_for: { floor: [[0, -3, 5, 0.24], ...way(4, 31)], pieces: () => [['great_bowl', 0, -12.7, 0, 1.4]] },
  still_at_his_post: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['bastion_top', 0, -11, 0, 1.4]] },
  she_drank_it: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['drunk_gate', 0, -9]] },
  listening_to_her: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['listening_horn', 0, -11.1, 0, 1.4]] },
  the_road_under_it: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 3.4)], pieces: () => [['road_cake', 0, -10.1, 0, 1.4]] },
  one_gets_used_to_it: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['sulphur_spire', 0, -10.4, 0, 1.35]] },
  what_it_ran_over: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['glass_wave', 0, -11.8, 0, 1.4]] },
  please_take_turns: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['chimney_perch', 0, -9.3, 0, 1.2]] },
  hats_off: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['hat_tree', 0, -8]] },
  she_is_on_nights: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['glass_nurse', 0, -9.8, 0, 1.35]] },
  the_other_whistle: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 3.2)], pieces: () => [['shift_whistles', 0, -9]] },
  forty_ovens: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['bottle_kiln', 0, -10]] },
  the_second_gate: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['second_gate', 0, -9.3, 0, 1.1]] },
  back_by_spring: { floor: [[0, -5, 5, 0.24], ...way(4, 31)], pieces: () => [['maypole', 0, -7, 0, 1.1]] },
  nothing_was_ever_sown: { floor: [[0, -1, 5, 0.24], ...way(6, 31, 2.4)], pieces: () => [['ash_sower', 0, -12.1, 0, 1.4]] },
  from_four_hundred_roofs: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['vane_heap', 0, -11, 0, 1.2]] },
  done_in_a_minute: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['supper_beam', -1.6, -9.7, 0, 1.35]] },
  please_water: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 2.4)], pieces: () => [['bean_tower', 0, -8.6, 0, 1.2]] },
  to_save_the_arm: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['waving_hand', 0, -8]] },
  open_on_thursday: { floor: [[0, -2, 5, 0.24], ...way(5, 31, 3.2)], pieces: () => [['ticket_booth', 0, -9.6, 0, 1.3]] },
};
