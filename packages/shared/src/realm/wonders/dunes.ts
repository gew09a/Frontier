import type { Wonder } from './kit.ts';

/** The Sunscar: what one sees through the heat. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const DUNES_WONDERS: Readonly<Record<string, Wonder>> = {
  in_case_of_rain: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['rain_funnel', 0, -10.7, 0, 1.35]] },
  going_somewhere: { floor: [[0, -2, 5, 0.2], ...way(5, 30)], pieces: () => [['cloth_thorn', 0, -8.4, 0, 1.3]] },
  the_rest_was_going: { floor: [[0, 2, 6, 0.24], ...way(9, 36, 3)], pieces: () => [['colossus_feet', 0, -12]] },
  baked_at_noon: { floor: [[0, -1, 5, 0.3], ...way(6, 30)], pieces: () => [['noon_oven', 0, -10, 0, 1.2]] },
  every_bucket_sealed: { floor: [[0, 0, 5, 0.24], ...way(7, 30)], pieces: () => [['sealed_wheel', 0, -8.6, 0.5, 1.1]] },
  here_we_stop: { floor: [[0, -2, 5, 0.1], ...way(5, 32, 2.6, 0.12)], pieces: () => [['salt_anchor', 0, -8]] },
  you_again: { floor: [[0, -2, 5, 0.16], ...way(5, 31, 2.2, 0.16)], pieces: () => [['mirror_face', 0, -8.1, 0, 1.1]] },
  it_came_from_above: { floor: [[0, -1, 5, 0.12], ...way(6, 31, 2.4, 0.14)], pieces: () => [['glass_tree', 0, -8.5, 0, 1.35]] },
  threaded: { floor: [[0, 0, 5, 0.2], ...way(7, 32)], pieces: () => [['threaded_rock', 0, -11]] },
  number_seven: { floor: [[0, 0, 5, 0.3], ...way(7, 32, 3.2, 0.3)], pieces: () => [['seventh_door', 0, -11]] },
  under_lock: { floor: [[0, 0, 5, 0.3], ...way(7, 30)], pieces: () => [['locked_well', 0, -8.3, 0, 1.4]] },
  not_a_frog: { floor: [[0, 0, 5, 0.16], ...way(7, 31)], pieces: () => [['sheeted_frog', 0, -11.2, 0, 1.4]] },
  told_to_wait: { floor: [[0, 0, 5, 0.2], ...way(7, 31)], pieces: () => [['chin_king', 0, -11.2, 0, 1.4]] },
  mind_the_last_step: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 3)], pieces: () => [['broken_stair', 0, -11]] },
  one_cup: { floor: [[0, 2, 5, 0.2], ...way(9, 33)], pieces: () => [['kings_table', 0, -8.7, 0, 1.4]] },
};
