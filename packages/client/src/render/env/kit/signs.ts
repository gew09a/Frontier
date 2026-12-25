import { FOOTPRINTS, type SignOf, type Structure, type StructureKind } from '@frontier/shared';

/**
 * What hangs over the door of a house in which something is made, sold or taught. It says what is inside to those who cannot
 * read, and the rule about doors keeps the promise (shared/sense/doors.ts). Metres from the middle of the house, then which of
 * the signs (vale/festive.ts) and how large.
 */
type Hung = readonly [x: number, z: number, look: number, s: number];
const LOOKS: Readonly<Record<SignOf, number>> = { general: 1, fish: 3, weapons: 4, armor: 5, herbs: 6, magic: 8, inn: 10 };
/** Where on the front there is room for it, beside the door and clear of it. */
const AT: Readonly<Partial<Record<StructureKind, readonly [x: number, z: number, s: number]>>> = { smithy: [-3.0, 2.46, 0.72], armory: [-0.55, 1.9, 0.85], storehouse: [2.1, 2.74, 0.88], warehouse: [2.3, 3.95, 0.95], guildhall: [2.6, 4.05, 1], mage_tower: [0.62, 2.7, 0.9], store: [1.2, 1.98, 0.85], inn: [-2.4, 4.3, 1], longhouse: [1.9, 3.05, 0.85], watch_house: [-0.4, 2.78, 0.85], harbour_house: [0.4, 3.34, 0.85] };
const place = (s: Structure): readonly [number, number, number] => { if (s.kind === 'cottage') return [s.seed % 3 === 1 ? 2.45 : -0.1, 2.52, 0.68]; if (s.kind === 'townhouse' || s.kind === 'fine_house') return [s.seed % 3 === 1 ? -0.1 : 0.1, 2.76, 0.9]; const f = FOOTPRINTS[s.kind]; return AT[s.kind] ?? [1.4, f.k === 'box' ? f.hz : 2.6, 0.85]; };
export const signOf = (s: Structure): Hung | null => { if (!s.sign) return null; const [x, z, k] = place(s); return [x, z, LOOKS[s.sign], k]; };
/** Who sells and who does not has been asked wherever there are people with names (realm/signs.ts). A place that players have founded goes by what is built there; and a storehouse or a hall is no shop, its sign says what it is. */
const BY_KIND: Readonly<Partial<Record<string, Hung>>> = {
  'townhouse:0': [0.1, 2.76, 2, 0.92], 'townhouse:1': [-0.1, 2.76, 1, 0.92], 'townhouse:2': [0.1, 2.76, 6, 0.86], smithy: [-3.0, 2.46, 4, 0.72], armory: [-0.55, 1.9, 5, 0.85], storehouse: [2.1, 2.74, 7, 0.88], guildhall: [2.6, 4.05, 9, 1], mage_tower: [0.62, 2.7, 8, 0.9],
};
const NO_SHOP = /^(storehouse|guildhall)$/;
export const signByKind = (s: Structure): Hung | null => s.sign === null && !NO_SHOP.test(s.kind) ? null : signOf(s) ?? BY_KIND[`${s.kind}:${s.seed % 3}`] ?? BY_KIND[s.kind] ?? null;
