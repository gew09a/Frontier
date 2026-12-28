import { both, type Wonder } from './kit.ts';

/** The Highmarch: what really stood there, before anybody sang about it. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.24): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const MARCH_WONDERS: Readonly<Record<string, Wonder>> = {
  nine_cows: { floor: [[0, 0, 6, 0.2], [0, -9, 5, 0.2], ...way(7, 31)], pieces: () => [['cow_gate', 0, -9]] },
  whose_banner: { floor: [[0, 6, 6, 0.24], ...way(13, 33)], pieces: () => [['unfinished_broch', 0, -7.5, 0, 1.25]] },
  left_over_lines: { floor: [[0, 0, 6, 0.1], [-12, 0, 4, 0.1], [12, 0, 4, 0.1], ...way(8, 31)], pieces: () => [['song_tower', 0, -9]] },
  a_yard_higher: { floor: [[0, 1, 6, 0.2], ...way(8, 31)], pieces: () => [['yard_higher', 0, -7.6]] },
  end_of_the_verse: { floor: [[0, 0, 5, 0.2], [0, 11, 5, 0.3], ...way(18, 33)], pieces: () => [['verse_cairn', 0, -11.4, 0, 1.4]] },
  nobody_noticed: { floor: [[0, 1, 4, 0.1], ...way(6, 32, 2.4, 0.1)], pieces: () => [['posy_behind', 0, -9.7]] },
  two_hundred_years: { floor: way(-6, 33, 3, 0.4), pieces: () => [['old_tip', 0, -20, 0, 1.3], ...both((s) => [['young_tip', s * 8.2, 20, s * 0.7, 0.62, 0], ['young_tip', s * 9.6, 10.6, s * 0.4 + 2, 0.8, s > 0 ? 0 : 2], ['young_tip', s * 11.6, 0, s * 0.5, 1, 1], ['young_tip', s * 17, -9, s * 0.9, 1.3, s > 0 ? 2 : 1]])] },
  nine_names: { floor: [[0, 2, 5, 0.3], ...way(8, 32)], pieces: () => [['counting_cow', 0, -8]] },
  still_a_table: { floor: way(18, 33, 2.6, 0.1), pieces: () => [['wedding_table', 0, -1]] },
  sharpened_everything: { floor: [[0, 0, 7, 0.4], ...way(9, 31)], pieces: () => [['red_tent', 0, -10.3, 0, 1.25]] },
  front_row: { floor: [[0, -3, 6, 0.24], ...way(5, 31)], pieces: () => [['sorted_stones', 0, -11.4]] },
  nobody_at_it: { floor: [[0, 0, 5, 0.5], [-7, 5, 4, 0.4], ...way(6, 32, 3.2, 0.5)], pieces: () => [['pit_wheel', 0, -10]] },
  whose_turn: { floor: [[0, 2, 6, 0.24], ...way(9, 35)], pieces: () => [['stone_chair', 0, -19]] },
  kindly_left: { floor: [...way(-33, -15, 2.6, 0.1), [0, -3, 4, 0.1], ...way(4, 33, 2.6, 0.1)], pieces: () => [['two_rocks', 0, -9.1]] },
  item_one: { floor: [[0, 7, 6, 0.24], ...way(14, 33), ...way(-29, -17)], pieces: () => [['north_stones', 0, -12]] },
  sixty_nests: { floor: [[0, 1, 4, 0.1], ...way(8, 31, 2.6, 0.14)], pieces: () => [['helmet_nest', 0, -10.3, 0, 1.4]] },
  eyes_down: { floor: way(-33, 37, 3.4, 0.4), pieces: () => [['seated_giant', 0, -14.5]] },
  a_larger_sheep: { floor: [[0, 1, 5, 0.14], [21, 5, 4, 0.14], ...way(8, 32)], pieces: () => [['wall_throne', 0, -12]] },
  this_morning: { floor: [[0, 1, 6, 0.2], [20, 2, 4, 0.2], ...way(8, 33)], pieces: () => [['carved_cliff', 0, -12.6]] },
};
