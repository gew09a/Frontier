import type { Wonder } from './kit.ts';

/** Gloamwood: what is left when nobody has burnt it yet, and what is left when somebody has. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.18): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const GLOAM_WONDERS: Readonly<Record<string, Wonder>> = {
  never_tapped: { floor: [[0, 6, 7, 0.1], [12, 9, 7, 0.08], [-11, 9, 5, 0.16], [0, 16, 4, 0.16], [0, 24, 3.4, 0.18], [0, 32, 3.4, 0.18]], pieces: () => [['unlit_tree', 0, -9, 0.35], ['boring_bar', 0.4, 6.8, 0.06]] },
  one_hour_only: { floor: [[0, -5, 6, 0.16], ...way(3, 32)], pieces: () => [['noon_dial', 0, -14, 0, 1.4]] },
  number_forty: { floor: [[0, -2, 5, 0.18], ...way(5, 32)], pieces: () => [['post_forty', 0, -6.1, 0, 1.1]] },
  the_last_number: { floor: [[0, -1, 5, 0.3], ...way(6, 32)], pieces: () => [['last_number', -1, -9]] },
  raked_every_day: { floor: [[0, -3, 6, 0.24], ...way(5, 32)], pieces: () => [['burnt_stove', 0, -11.4, 0, 1.2]] },
  first_in_the_line: { floor: [[-7, -4, 4, 0.2], [1.4, -4, 4, 0.2], [9.6, -4, 4, 0.2], ...way(3, 32)], pieces: () => [['stone_mourner', -7, -8, 0.16, 1, 0], ['stone_mourner', 1.4, -9, 0, 1, 1], ['stone_mourner', 9.6, -8, -0.16, 1, 2]] },
  a_chair_for_you: { floor: [[0, -3, 5, 0.18], ...way(4, 32)], pieces: () => [['black_marquee', 0, -11.7, 0, 1.4]] },
  bricked_from_within: { floor: [[0, -4, 6, 0.2], ...way(4, 33)], pieces: () => [['blind_front', 0, -9]] },
  mind_the_crutches: { floor: [[0, -1, 5, 0.12], ...way(6, 32)], pieces: () => [['crutched_fir', -1, -7]] },
  clipped_on_thursdays: { floor: [[0, -2, 5, 0.12], ...way(5, 32)], pieces: () => [['yew_vigil', 0, -8, 0, 1.4]] },
  a_good_catch: { floor: [[0, -1, 5, 0.2], ...way(6, 32)], pieces: () => [['lamp_net', 0, -9.8, 0, 1.3]] },
  the_knot: { floor: [[0, -5, 6, 0.24], ...way(3, 32)], pieces: () => [['great_knot', 0, -5.9, 0, 1.4]] },
  sorted_by_year: { floor: [[0, -2, 5, 0.24], ...way(5, 33)], pieces: () => [['lantern_heap', 0, -12.8, 0, 1.3]] },
  eleven_in_the_morning: { floor: [[0, 0, 4, 0.1], ...way(6, 32, 2.4)], pieces: () => [['noon_willow', 0, -8.5, 0, 1.3]] },
  a_fine_afternoon: { floor: [[0, -5, 6, 0.24], ...way(3, 33)], pieces: () => [['curtain_front', 0, -11]] },
  one_note_held: { floor: [[0, -4, 6, 0.24], ...way(4, 32)], pieces: () => [['vat_hoist', 0, -10]] },
  please_push: { floor: [[0, -2, 5, 0.3], ...way(5, 33)], pieces: () => [['rent_door', 0, -10.5, 0, 1.4]] },
};
