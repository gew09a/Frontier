import type { Wonder } from './kit.ts';

/** Dawnreach: what a country puts up that is quite sure that everything is well. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.26): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const REACH_WONDERS: Readonly<Record<string, Wonder>> = {
  four_thousand_men: { floor: [[0, 12, 6, 0.24], [0, -13, 4, 0.1], ...way(19, 33)], pieces: () => [['straw_marshal', 0, -20, 0, 1.4]] },
  orderly_fire: { floor: [[0, 2, 5, 0.1], [-12, 2, 4, 0.1], [12, 2, 4, 0.1], ...way(10, 31)], pieces: () => [['stacked_hearths', 0, -5.3, 0, 1.2]] },
  breakfast_is_laid: { floor: [[0, -7, 4, 0.12], [0, 1, 4, 0.12], ...way(8, 31)], pieces: () => [['hop_tent', 0, -14.2, 0, 1.4]] },
  letters_for_the_ninth: { floor: [[0, 3, 6, 0.2], ...way(10, 31)], pieces: () => [['letter_elm', 0, -2, 0.3]] },
  one_kettle: { floor: [[0, 0, 6, 0.08], [0, -5, 4, 0.1], ...way(9, 29, 2.4, 0.14)], pieces: () => [['coat_willow', 0, -10.1, 0, 1.35]] },
  one_side_is_down: { floor: [[0, 0, 9, 0.6], ...way(9, 33, 3.2, 0.5)], pieces: () => [['barge_scale', 0, -4]] },
  rain_by_tradition: { floor: [[0, -3, 5, 0.6], ...way(4, 42, 3, 0.4)], pieces: () => [['rain_throne', 0, -13.6, 0, 1.4]] },
  told_in_writing: { floor: [[0, 0, 5, 0], ...way(7, 31, 2.6, 0.1)], pieces: () => [['cow_notice', 0, -6.3, 0, 1.4]] },
  one_has_been_dug: { floor: [[0, -17, 5, 0.1], ...way(-10, 32, 2.6, 0.14)], pieces: () => [['painted_house', 0, -24]] },
  eight_of_them_box: { floor: [[0, 0, 7, 0.4], ...way(9, 35, 3, 0.4)], pieces: () => [['box_swan', 0, -1.8, 0.5, 1.4]] },
  the_one_stain: { floor: [[0, -5, 6, 0.1], ...way(3, 31)], pieces: () => [['stained_sheet', 0, -12.2, 0, 1.4]] },
  no_lamps_on_them: { floor: [[0, -5, 7, 0.7], ...way(3, 37, 3, 0.5)], pieces: () => [['ticket_lamps', 0, -4.4, 0, 1.4]] },
  very_best_manners: { floor: [[0, -5, 5, 0.06], ...way(3, 31, 3, 0.1)], pieces: () => [['nameless_lugger', 0, -15.1, 0.35, 1.15]] },
  the_appointment: { floor: [[0, 0, 5, 0.14], ...way(7, 44, 2.6, 0.18)], pieces: () => [['antler_seat', 0, -7.4, 0, 1.4]] },
  before_the_poplars: { floor: [[0, 3, 6, 0.24], ...way(10, 33)], pieces: () => [['poplar_beacon', 0, -3]] },
  a_little_light_back: { floor: [[0, 3, 5, 0.04], ...way(9, 33, 2.8, 0.1)], pieces: () => [['lamp_dredger', 0, -5.8, 0.3, 1.4]] },
  every_stone_but_one: { floor: way(-30, 41, 3.2, 0.34), pieces: () => [['white_stone', -12, -3.4, 0.4, 1.4]] },
  the_way_south: { floor: [[0, 24, 5, 0.5], ...way(-14, 39, 2.8, 0.4)], pieces: () => [['pointing_saint', 0, 27, 0.2, 1.3]] },
  count_your_fingers: { floor: way(-30, 43, 3, 0.3), pieces: () => [['last_milestone', 8, -17.6, -0.7, 1.4]] },
  sign_here: { floor: way(-32, 39, 5, 0.12), pieces: () => [['great_wagon', 0, 16.4, 0, 1.4]] },
};
