import type { Lit } from '../env/kit/wonders/lit.ts';

/** What shines about the places of the natives: fires behind doors, mouths of furnaces, coals on a tower. */
export const NATIVE_LIT: Readonly<Record<string, Lit>> = {
  vhar_wargate: { at: [0, 1.6, 0.9], size: 2.4, warm: 1, k: 1, reach: 13 }, vhar_wargate_high: { at: [0, 2.4, 1.1], size: 3.2, warm: 1, k: 1, reach: 17 }, vhar_wargate_great: { at: [0, 3.2, 1.3], size: 4.2, warm: 1, k: 1, reach: 22 },
  vhar_loft: { at: [0, 1.2, 3.3], size: 0.8, warm: 1, k: 0.5, reach: 6 }, vhar_row: { at: [0, 1.7, 3.6], size: 1, warm: 1, k: 0.5, reach: 7 }, vhar_great: { at: [0, 2.2, 9.8], size: 2, warm: 1, k: 0.8, reach: 12 },
  vhar_hall: { at: [0, 1.4, 5.6], size: 1.1, warm: 1, k: 0.6, reach: 8 }, vhar_furnace: { at: [-1.4, 0.9, 1.4], size: 1.6, warm: 1, k: 1, reach: 10 }, vhar_tower: { at: [0, 8.9, 0], size: 1.5, warm: 1, k: 0.9, reach: 0 }, vhar_seat: { at: [0, 2.6, 6.2], size: 2.4, warm: 1, k: 0.9, reach: 14 }, hide_hut: { at: [0, 1.1, 2], size: 0.8, warm: 1, k: 0.5, reach: 5.5 },
  old_gate: { at: [4.85, 4.75, 3.25], size: 1.5, warm: 1, k: 0.9, reach: 12 }, old_shut_gate: { at: [4.85, 4.75, 3.25], size: 1.5, warm: 1, k: 0.9, reach: 12 }, old_bridgehead: { at: [4.45, 3.5, 3], size: 1.4, warm: 1, k: 0.8, reach: 10 }, old_watchtower: { at: [0, 13.4, 0], size: 2.4, warm: 1, k: 1, reach: 0 },
};
