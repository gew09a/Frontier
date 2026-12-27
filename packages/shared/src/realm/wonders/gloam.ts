import type { Wonder } from './kit.ts';

/** Gloamwood: what is left when nobody has burnt it yet, and what is left when somebody has. By the name of the heart (hearts.ts). */
export const GLOAM_WONDERS: Readonly<Record<string, Wonder>> = {
  never_tapped: { floor: [[0, 6, 7, 0.1], [12, 9, 7, 0.08], [-11, 9, 5, 0.16], [0, 16, 4, 0.16], [0, 24, 3.4, 0.18], [0, 32, 3.4, 0.18]], pieces: () => [['unlit_tree', 0, -9, 0.35], ['boring_bar', 0.4, 6.8, 0.06]] },
};
