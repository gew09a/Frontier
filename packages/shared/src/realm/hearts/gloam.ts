import type { Piece } from '../draft.ts';
import { TOOLS, type Ground } from '../grounds.ts';

/** Gloamwood: where nobody pays, and what comes to the window about it. What stands in the middle of each: wonders/gloam.ts. */
const { E, W, N, any, some } = TOOLS;
const way = (from: number, to: number, r = 2.6): [number, number, number][] => Array.from({ length: Math.round((to - from) / 6) + 1 }, (_, i): [number, number, number] => [0, from + i * 6, r]);

export const GLOAM = {
  /** The Unlit Tree. On the one side the benches of those who used to come and ask it how it was, on the other the Chandlery, with a drill. */
  never_tapped: { open: 34, seat: [[0, -9, 9], [0.4, 6.8, 4.6]], spot: [4.4, 4.6], want: ['flat'], crew: [[0, 15], [-17, 9], [19, 6]], gates: [[0, 38]], worn: [[0, 6, 6], [-11, 9, 5], [12, 10, 6], ...way(14, 36)], pieces: (r) => [
    ...[13, 17.5, 22].flatMap((d, k) => [-1.02, -0.78, -0.54].map((a): Piece => ['stone_bench', Math.sin(a) * d - 2, Math.cos(a) * d - 3 + k * 0.4, a + N, 1])).filter(() => r() > 0.14), ['old_stone', -21, 2, E, 1.1], ['old_stone', -22.4, 9.6, E - 0.2, 0.9],
    ['bandit_tent', 19, 14.6, -2.2], ['bandit_tent', 23.4, 9, -1.7], ['cart', 10.6, 16.4, 0.5], ...some('crates', [[14.4, 9.4], [16, 11.4, 0.8]], r), ...some('barrels', [[12.4, 5.4], [20.4, 19]], r), ['cord_wood', 24.6, 2, 0.2], ['tool_rack', 11, 1.6, W], ['stone_sled', 6.6, 13.6, 0.9], ['notice_board', 7.4, 24, -0.4], ...some('rubble', [[-13, 22, 0.8], [-26, -9]], r, 1, 0.3), ['bramble', -17, -13, any(r)], ['bramble', 16, -15, any(r)],
  ] },
} satisfies Record<string, Ground>;
