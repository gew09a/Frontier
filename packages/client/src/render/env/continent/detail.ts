import { PAINTED } from '../../materials/look.ts';

/**
 * How much of the land is drawn, for four kinds of machine. The renderer picks one when it has seen how
 * long pictures take; everything else reads what holds now.
 */
export interface Finesse {
  /** Squares of ground between one level of detail and the next (select.ts). */
  reach: number;
  /** Share of the grass and flowers, and of the small things that lie about. */
  cover: number; dress: number;
  /** Triangles all the undergrowth together may cost. */
  green: number;
  /** Share of the distance up to which a tree has all its leaves. */
  near: number;
  /** Where single trees end and groves begin, and where the last grove stands, metres. */
  cards: number; groves: number;
  /** Houses and what stands between them: shares of the distance up to which they are drawn in full, and up to which their small things are drawn at all. */
  things: readonly [full: number, small: number];
}
export type FinesseLevel = 0 | 1 | 2 | 3;
export const FINESSE: readonly Finesse[] = [
  // Only what is in sight is drawn (crop.ts), so twice as much can stand for the same price: on bare earth nobody sees a meadow.
  { reach: 64, cover: PAINTED ? 0.7 : 0.35, dress: 0.35, green: 90_000, near: 0.5, cards: 430, groves: 1700, things: [0.36, 0.55] },
  { reach: 74, cover: 0.65, dress: 0.65, green: PAINTED ? 240_000 : 200_000, near: 0.65, cards: 590, groves: 2300, things: [0.62, 0.75] },
  { reach: 88, cover: 1, dress: 1, green: PAINTED ? 560_000 : 300_000, near: 0.8, cards: 760, groves: 3000, things: [1, 1] },
  { reach: 104, cover: 1, dress: 1, green: PAINTED ? 900_000 : 620_000, near: 1, cards: 900, groves: 3800, things: [1.2, 1] },
];
