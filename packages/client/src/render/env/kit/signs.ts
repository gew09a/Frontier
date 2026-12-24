import type { Structure } from '@frontier/shared';

/**
 * What hangs over the door of a house in which something is made, sold or kept. It says what is inside to those who cannot
 * read, and the room behind the door keeps the promise (vale/shops.ts). Metres from the middle of the house, then which of
 * the signs (vale/festive.ts) and how large.
 */
type Hung = readonly [x: number, z: number, look: number, s: number];
const SIGNS: Readonly<Partial<Record<string, Hung>>> = {
  'townhouse:0': [0.1, 2.76, 2, 0.92], 'townhouse:1': [-0.1, 2.76, 1, 0.92], 'townhouse:2': [0.1, 2.76, 6, 0.86], smithy: [-3.0, 2.46, 4, 0.72], armory: [-0.55, 1.9, 5, 0.85], storehouse: [2.1, 2.74, 7, 0.88], guildhall: [2.6, 4.05, 9, 1], mage_tower: [0.62, 2.7, 8, 0.9],
};
export const signOf = (s: Structure): Hung | null => SIGNS[`${s.kind}:${s.seed % 3}`] ?? SIGNS[s.kind] ?? null;
