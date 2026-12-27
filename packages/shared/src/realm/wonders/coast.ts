import type { Wonder } from './kit.ts';

/** Skerrow: what the sea has left, and what people have tied down. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const COAST_WONDERS: Readonly<Record<string, Wonder>> = {
  wall_with_the_glass: { floor: [[0, 4, 5, 0.12], [13, -8, 4, 0.1], ...way(12, 30)], pieces: () => [['crab_hull', 13, -14, 0.3]] },
  moved_house: { floor: [[2, 12, 5, 0.1], [2, -2, 4, 0.04], [1, -10, 3.4, 0.04], [0, -18, 5, 0.06], ...way(18, 32)], pieces: () => [['moved_house', 2, 5, 0.22]] },
  full_house: { floor: [[0, 3, 5, 0.2], ...way(9, 29, 2.6)], pieces: () => [['egg_stack', 0, -6, 0.3]] },
  first_box: { floor: [[0, -10, 5, 0.66], ...way(-4, 26, 3, 0.6)], pieces: () => [['first_box', 0, -15.4]] },
  very_large_kettle: { floor: [[0, 0, 8, 0.1], ...way(9, 30)], pieces: () => [['wreckers_kettle', 0, -1.5, 0.2]] },
  one_got_away: { floor: [[8, 0, 6, 0], [0, 4, 6, 0.08], ...way(11, 30)], pieces: () => [['tipped_pot', 8, -8, 0.35]] },
  ladies_from_the_bows: { floor: [[0, -18, 6, 0.16], ...way(-10, 35, 3, 0.14)], pieces: () => [['bow_lady', 0, -26, 0]] },
  fresh_flowers: { floor: [[0, -7, 5, 0.66], ...way(0, 40, 2.8, 0.4)], pieces: () => [['salt_chapel', 0, -17], ['odd_grave', 21, 29, -0.7]] },
  drying_day: { floor: [[0, -6, 6, 0.2], ...way(2, 32, 3)], pieces: () => [['cliff_door', 0, -15]] },
  empty_market: { floor: [[0, -8, 5, 0.3], ...way(-2, 31, 3.2, 0.34)], pieces: () => [['needle_stack', 0, -17, 0.4]] },
  tied_down: { floor: [[0, 1, 5, 0.12], ...way(8, 32)], pieces: () => [['moored_smack', 0, -9, 0.5]] },
  bad_fence: { floor: [[0, 2, 5, 0.2], [0, -9, 4, 0.04], ...way(9, 32)], pieces: () => [['dusk_gate', 0, -4]] },
  slippers_by_size: { floor: [[0, -8, 5, 0.5], [0, -22, 3.6, 0.72], [0, -29, 3.6, 0.72], ...way(0, 31, 3, 0.4)], pieces: () => [['drowned_gate', 0, -16]] },
  a_clear_day: { floor: [[0, -9, 6, 0.2], ...way(0, 30)], pieces: () => [['blow_organ', 0, -17]] },
  way_round: { floor: [[0, 6, 6, 0.3], ...way(13, 36, 3, 0.26)], pieces: () => [['cape_light', 0, -3]] },
  wood_of_glass: { floor: [[0, 0, 4, 0.1], ...way(6, 33, 2.6, 0.14)], pieces: () => [['glass_crown', 0, -9, 0.5]] },
};
