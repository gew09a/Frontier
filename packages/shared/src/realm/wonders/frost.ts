import type { Wonder } from './kit.ts';

/** Frostmere: what has been put down for a moment. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.24): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const FROST_WONDERS: Readonly<Record<string, Wonder>> = {
  nine_quilts: { floor: [[0, -2, 5, 0.3], ...way(5, 32, 3)], pieces: () => [['quilted_hall', 0, -10.3, 0, 1.25]] },
  rearranged: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['ice_seat', 0, -10.2, 0, 1.4]] },
  for_the_journey: { floor: [[0, 0, 5, 0.3], ...way(7, 31)], pieces: () => [['roped_house', 0, -9.4, 0.3, 1.4]] },
  since_april: { floor: [[0, -1, 5, 0.3], ...way(6, 31)], pieces: () => [['water_post', 0, -7.6, 0, 1.4]] },
  the_last_ceiling: { floor: [[0, -3, 6, 0.3], ...way(6, 32)], pieces: () => [['last_ceiling', 0, -10, 0, 1.4]] },
  the_first_of_them: { floor: [[0, 0, 5, 0.2], ...way(7, 31)], pieces: () => [['standing_mammoth', 0, -10.4, 0.4, 1.4]] },
  swears_to_it: { floor: [[0, -2, 6, 0.24], ...way(6, 34)], pieces: () => [['last_blue', 0, -14]] },
  leave_it_cut: { floor: [[0, -1, 5, 0.3], ...way(6, 31, 2.4)], pieces: () => [['wood_hut', 0, -8.8, 0, 1.4]] },
  back_in_a_minute: { floor: way(-1, 33, 3.4, 0.4), pieces: () => [['door_sledge', 0, -10.6, 0.16, 1.4]] },
  please_be_seated: { floor: [[0, -1, 5, 0.24], ...way(6, 33)], pieces: () => [['stave_church', 0, -10]] },
  two_hands: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['hand_stone', 0, -8.8, 0, 1.4]] },
  put_things_back: { floor: [[0, -2, 6, 0.3], ...way(6, 32, 3)], pieces: () => [['giant_shelves', 0, -10.3, 0, 1.15]] },
  by_the_pound: { floor: [[0, -9, 4, 0.3], [0, -15, 3, 0.2], ...way(-2, 32, 3, 0.3)], pieces: () => [['tusk_pair', 0, -7], ['tusk_pair', 0, -10.6, 0.03, 0.76], ['tusk_pair', 0, -13.4, -0.04, 0.58]] },
  hold_the_banister: { floor: [[0, -2, 5, 0.24], ...way(6, 33)], pieces: () => [['newel_post', 1.6, -10.4, 0, 1.15]] },
  smell_of_onions: { floor: [[0, 0, 5, 0.24], ...way(7, 32)], pieces: () => [['giant_ladle', 0, -10.3, 0, 1.35]] },
};
