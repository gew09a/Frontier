import type { KitId } from '../kit/structures.ts';

/**
 * What the shared layout does not know about, because nobody can bump into it: the graves the town
 * has dug this winter, outside the north gate where everyone walks past them. Only flat, harmless
 * things belong here; whatever could stop an arrow or a foot has to be a structure.
 */
export interface Dressing { kind: KitId; x: number; z: number; yaw: number; s: number }
export const DRESSING: readonly Dressing[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
  // Two rows of four, laid by tired people: nothing is quite in line.
  kind: 'fresh_grave' as const, x: -14 - (i % 4) * 1.9 + Math.sin(i * 7.3) * 0.18, z: 56 - Math.floor(i / 4) * 3.3 + Math.cos(i * 5.1) * 0.2, yaw: 0.12 + Math.sin(i * 3.7) * 0.12, s: 0.92 + (i % 3) * 0.07,
}));
/** Where the crows wait. */
export const CROWS = { x: -16.8, z: 53.6 } as const;
