import type { Wonder } from './kit.ts';

/** Jadewater: what has been left here for a moment. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.24): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const JADE_WONDERS: Readonly<Record<string, Wonder>> = {
  small_bandstand: { floor: [[0, 2, 5, 0.12], ...way(9, 32, 2.6, 0.2)], pieces: () => [['bandstand', 0, -7.8, 0, 1.4]] },
  nine_steps: { floor: way(-8, 32, 3, 0.3), pieces: () => [['landing_stair', 0, -16.9, 0, 1.4]] },
  on_tiptoe: { floor: [[0, -1, 5, 0.2], ...way(6, 30, 2.4, 0.14)], pieces: () => [['tiptoe_tree', 0, -3]] },
  one_ship_for_everybody: { floor: way(-5, 33, 2.8, 0.2), pieces: () => [['punctual_bow', 0, -15.3, 0, 1.2]] },
  place_cards: { floor: [[0, -14, 4, 0.1], ...way(12, 33, 3, 0.2)], pieces: () => [['family_row', 0, -19.6, 0, 1.4]] },
  keeps_time: { floor: [[0, 0, 6, 0.24], ...way(8, 31)], pieces: () => [['palm_drum', 0, -10.8, 0, 1.4]] },
  please_do_not: { floor: [[0, 0, 5, 0.12], ...way(8, 31, 2.4, 0.14)], pieces: () => [['moss_chair', 0, -8.4, 0, 1.4]] },
  it_was_not_enough: { floor: [...way(-3, 11, 3, 0.1), ...way(20, 34)], pieces: () => [['paper_boat', 0, -11.4, 0.12, 1.4]] },
  somebody_has_swept: { floor: [[0, 0, 7, 0.3], ...way(9, 32, 3.2, 0.3)], pieces: () => [['swept_mouth', 0, -2.9, 0, 1.4]] },
  feast_of_oil: { floor: way(-13, 32, 3, 0.2), pieces: () => [['resting_lamps', 0, -19.4, 0, 1.15]] },
  river_miscellaneous: { floor: [[0, -2, 5, 0.3], [0, 10, 4, 0.3], ...way(16, 32)], pieces: () => [['river_sieve', 0, -12.2, 0, 1.4]] },
  money_on_the_spring: { floor: [[0, 5, 6, 0.24], [6, 10, 4, 0.24], ...way(12, 33)], pieces: () => [['leaning_house', 0, -8, 0.2]] },
  lost_in_the_rain: { floor: [[0, 5, 5, 0.2], ...way(12, 31)], pieces: () => [['umbrella_tree', 0, -12.2, 0, 1.15]] },
  still_pleased: { floor: [[0, 1, 6, 0.4], ...way(8, 32, 3, 0.4)], pieces: () => [['cast_mould', 0, -6.4, 0, 1.4]] },
  ninth_floor: { floor: [[0, 5, 6, 0.24], ...way(12, 35, 3.2, 0.24)], pieces: () => [['attic_floor', 0, -7.8, 0, 1.4]] },
  one_boot_on_either_side: { floor: way(-30, 33, 2.6, 0.2), pieces: () => [['last_wet_stone', 0, -7.8, 0, 1.4]] },
};
