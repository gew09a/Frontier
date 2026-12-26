import { PLAIN } from '../../graphics.ts';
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
  /** Triangles all the undergrowth together may cost, and the share of its outermost ring. */
  green: number; edge: number;
  /** Trees as models: shares of the distances up to which one has all its leaves, and up to which it is one at all. Beyond that it is a card. */
  trees: readonly [full: number, model: number];
  /** The same for what lies about under them. */
  strewn: number;
  /** Where single trees end and groves begin, and where the last grove stands, metres. */
  cards: number; groves: number;
  /** Houses and what stands between them: shares of the distance up to which they are drawn in full, and up to which their small things are drawn at all. */
  things: readonly [full: number, small: number];
  /** And up to which a house, a wall or a tower is there at all. */
  large: number;
}
export type FinesseLevel = 0 | 1 | 2 | 3;
/** For which step a land is fetched before anybody sees it: the one the renderer is going to ask for. Otherwise all that is further out would come up in front of whoever has just arrived. */
export const expected = { level: 2 as FinesseLevel };
/**
 * For very weak machines (render/graphics.ts) there is one step only: nothing that covers the ground or lies about, trees as models only
 * where one could touch them, and beyond that as cards, all of them, for one runs into what stands there. No groves: fog hides where they begin.
 */
const POTATO: Finesse = { reach: 64, cover: 0, dress: 0, green: 0, edge: 0, trees: [0.3, 0.5], strewn: 0, cards: 240, groves: 0, things: [0.4, 0.7], large: 0.6 };
export const FINESSE: readonly Finesse[] = PLAIN ? [POTATO, POTATO, POTATO, POTATO] : [
  // Only what is in sight is drawn (crop.ts), so twice as much can stand for the same price: on bare earth nobody sees a meadow.
  { reach: 64, cover: PAINTED ? 0.7 : 0.35, dress: 0.35, green: 90_000, edge: 0, trees: [0.6, 1], strewn: 1, cards: 430, groves: 1700, things: [0.6, 0.8], large: 1 },
  { reach: 74, cover: 0.65, dress: 0.65, green: PAINTED ? 240_000 : 200_000, edge: 0, trees: [0.65, 1], strewn: 1, cards: 590, groves: 2300, things: [0.85, 1], large: 1 },
  { reach: 88, cover: 1, dress: 1, green: PAINTED ? 560_000 : 300_000, edge: 0.6, trees: [0.7, 1], strewn: 1, cards: 760, groves: 3000, things: [1, 1], large: 1 },
  // A card with room to spare (adaptive.ts): two and a half million triangles, and they go into the distances first.
  { reach: 192, cover: 1, dress: 1, green: PAINTED ? 3_200_000 : 620_000, edge: 1, trees: [2, 2], strewn: 1.7, cards: 1800, groves: 4400, things: [2, 2], large: 2 },
];
