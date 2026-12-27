import type { Wonder } from './kit.ts';

/** Stormcrown: what stands about up there, so that those below need not know of it. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const CROWN_WONDERS: Readonly<Record<string, Wonder>> = {
  they_sent_what_they_had: { floor: [[0, 0, 5, 0.24], [0, -8, 3, 0.2], ...way(7, 31)], pieces: () => [['spoon_gate', 0, -8]] },
  out_in_the_sea: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['school_globe', 0, -9]] },
  noted_as_a_nuisance: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['fallen_dome', 0, -10]] },
  one_night_off: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['oilskin_man', 0, -8]] },
  something_at_home: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['pack_heap', 0, -9]] },
  a_cupful: { floor: [[0, -1, 5, 0.24], ...way(6, 31)], pieces: () => [['cloud_net', 0, -9]] },
  whites_on_a_monday: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['sky_mangle', 0, -10]] },
  it_turns_by_itself: { floor: [[0, -2, 5, 0.24], ...way(5, 31)], pieces: () => [['whirl_dryer', 0, -8]] },
  not_sent: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['weather_rail', 0, -9]] },
  it_got_up: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['reared_wall', 0, -9]] },
  about_to_begin: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['singing_stones', 0, -9]] },
  from_the_left: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['milked_cloud', 0, -9]] },
  who_gets_what: { floor: [[0, -1, 5, 0.24], ...way(6, 31, 3.4)], pieces: () => [['weather_post', 0, -8]] },
  up_here: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['flag_rock', 0, -9]] },
  like_a_nail_into_cheese: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['roc_feather', 0, -9]] },
  since_the_fourteenth_of_april: { floor: [[0, 1, 5, 0.24], ...way(8, 31)], pieces: () => [['tight_cloud', 0, -9]] },
  where_it_rained: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['hammer_rock', 0, -10]] },
  a_stone_a_night: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['night_cairn', 0, -10]] },
  hold_on: { floor: [[0, 0, 5, 0.24], ...way(7, 31, 3.2)], pieces: () => [['red_rope', 0, -8]] },
};
