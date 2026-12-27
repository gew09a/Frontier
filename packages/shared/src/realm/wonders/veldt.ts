import type { Wonder } from './kit.ts';

/** The Amberveldt: what one sees over the grass. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.24): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const VELDT_WONDERS: Readonly<Record<string, Wonder>> = {
  thirty_summers: { floor: [[0, 3, 5, 0.3], ...way(10, 31)], pieces: () => [['strata_rick', 0, -10]] },
  the_bank: { floor: [[0, 11, 5, 0.3], [0, -8, 4, 0.1], ...way(18, 32)], pieces: () => [['hay_bank', 0, -18]] },
  every_stroke_hisses: { floor: [[0, 3, 5, 0.3], ...way(9, 32)], pieces: () => [['cold_forge', 0, -6.7, 0, 1.2]] },
  there_this_morning: { floor: [[0, 2, 5, 0.12], ...way(9, 32, 2.4, 0.14)], pieces: () => [['breakfast_edge', 0, -8.3, 0, 1.4]] },
  a_swell: { floor: way(-6, 32, 2.8, 0.2), pieces: () => [['grass_packet', 0, -15, 0.12]] },
  between_the_paws: { floor: [[0, -4, 6, 0.24], ...way(4, 35)], pieces: () => [['lying_lion', 0, -15.9, 0, 1.3]] },
  so_green: { floor: [[0, -15, 7, 0.4], ...way(10, 31)], pieces: () => [['burnt_yurt', 0, -16.7, 0, 1.4]] },
  described_as_staying: { floor: [[0, -3, 7, 0.4], ...way(6, 34, 2.6, 0.4)], pieces: () => [['guest_cage', 0, -4.6, 0, 1.3]] },
  the_way_down: { floor: [[0, 0, 7, 0.3], ...way(16, 33)], pieces: () => [['mounting_block', 0, -1.8, 0.3, 1.4]] },
  who_is_last: { floor: [[0, -13, 5, 0.3], ...way(-6, 36, 2.4, 0.24)], pieces: () => [['shut_door', 0, -18.2, 0, 1.2]] },
  there_are_critics: { floor: [[0, 1, 5, 0.2], ...way(8, 32)], pieces: () => [['licked_salt', 0, -6.5, 0, 1.2]] },
  forty_paces: { floor: way(-31, 33, 3, 0.4), pieces: () => [['moving_wagon', 0, -16, Math.PI]] },
  they_ring: { floor: [[0, -2, 5, 0.12], [0, 9, 4, 0.3], ...way(15, 33)], pieces: () => [['great_horns', 0, -10]] },
  this_years_fence: { floor: [[0, 11, 5, 0.3], ...way(17, 33)], pieces: () => [['edge_watch', 0, -20.6, 0, 1.25]] },
  the_one_that_is_out: { floor: [[4, -3, 5, 0.3], [4, 2, 4, 0.3], ...way(8, 32)], pieces: () => [['out_of_tune', 4, -7]] },
  everybody_has_won: { floor: way(-33, 33, 4, 0.5), pieces: () => [['first_cup', -15, 0, Math.PI / 2]] },
  generally_a_horse: { floor: [[0, 2, 5, 0.24], ...way(9, 31)], pieces: () => [['nearly_wings', 0, -11.6, 0, 1.35]] },
  used_to_be_led: { floor: [[0, 0, 6, 0.3], ...way(20, 34)], pieces: () => [['old_halter', 0, -2.3, 0, 1.1]] },
  nobody_sent_for_it: { floor: [[0, 2, 5, 0.24], ...way(9, 33)], pieces: () => [['blanket_wall', 0, -15.3, 0, 1.4]] },
};
