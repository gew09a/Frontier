import type { Wonder } from './kit.ts';

/** The Wyrmspine: what is left of her, and what people have put on it. By the name of the heart (hearts.ts). */
const way = (from: number, to: number, r = 2.8, grade = 0.2): [number, number, number, number][] => Array.from({ length: Math.round((to - from) / 7) + 1 }, (_, i): [number, number, number, number] => [0, from + i * 7, r, grade]);
export const WYRM_WONDERS: Readonly<Record<string, Wonder>> = {
  a_door_for_every_family: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['marrow_bone', 0, -10.4, 0, 1.4]] },
  to_keep_the_knights_off: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['tin_knight', 0, -8]] },
  look_the_other_way: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['modest_screen', 0, -8.3, 0, 1.3]] },
  it_has_set: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['tipped_vat', 0, -12.1, 0, 1.4]] },
  welcome_on_sundays: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['sunday_clock', 0, -8]] },
  it_will_rain: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['sinew_frame', 0, -8.2, 0, 1.2]] },
  then_he_sat_down: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['knob_thirty', 0, -9.9, 0, 1.3]] },
  pennies_in_it: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['open_hand', 0, -9]] },
  as_in_a_church: { floor: [[0, 0, 5, 0.24], [0, -10, 3.4, 0.2], [0, -17, 3.4, 0.2], [0, -24, 3.4, 0.2], [0, -30, 3.4, 0.2], ...way(7, 31, 3.2)], pieces: () => [['rib_pair', 0, -7, 0, 0.86], ['rib_pair', 0, -13.4, 0, 1, 1], ['rib_pair', 0, -20, 0, 0.96], ['rib_pair', 0, -26, 0, 0.8]] },
  during_the_soup: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['limp_ballista', 0, -10, 0, 1.4]] },
  with_its_hat_off: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['hatless_tower', -1, -9.4, 0, 1.15]] },
  children_half_price: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['fourpenny_sword', 0, -9]] },
  the_same_one_every_night: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['jaw_row', 0, -8.6, 0, 1.25]] },
  where_the_face_is: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['shut_eye', 0, -11.8, 0, 1.4]] },
  it_wont_be_long: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['last_grain', 0, -9]] },
  a_hollow_for_each: { floor: [[0, 0, 5, 0.24], ...way(7, 31)], pieces: () => [['niche_rock', 0, -9.4, 0, 1.15]] },
  fork_to_the_left: { floor: [[0, 0, 5, 0.24], [0, -7, 3, 0.2], [0, -14, 3, 0.2], [0, -21, 3, 0.2], ...way(7, 31, 3.2)], pieces: () => [['great_cutlery', 0, -9]] },
};
