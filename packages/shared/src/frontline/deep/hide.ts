import { hypot } from '../../exact.ts';
import { CELL_M, newBiomeMix, patches, type BiomeId, type Land } from '../../continent/index.ts';
import type { ScatterProp } from '../../frontier/layout.ts';
import { findCell } from '../../finds/index.ts';
import { builtOver } from '../../realm/builtTown.ts';
import { wornIn } from '../../realm/cell.ts';
import { dressCell, edgeCell, hedgeCell, thicketCell, type DressKind, type DressProp } from '../../realm/undergrowth/index.ts';

/**
 * What hides somebody who crouches: long grass, fern and reed, a bush he sits in, and the trunks of a wood. It is what one sees: the same patches the page plants its
 * tall growth in (client render/env/continent/patch.ts; client/test/deep-hide.test.ts holds the two together) and the very bushes it draws. Pure.
 */
type Tall = 'tallgrass' | 'plumes' | 'fern' | 'heather' | 'reeds';
/** How much one tuft to the square metre hides. Heather goes up to the knee, reed over the head. */
const WORTH: Readonly<Record<Tall, number>> = { tallgrass: 0.75, plumes: 1.1, fern: 1.5, heather: 0.3, reeds: 2.6 };
/** What is left of each kind deep among trees, and how much more of it stands where they begin. */
const SHADED: Readonly<Record<Tall, readonly [deep: number, rim: number]>> = { tallgrass: [0.2, 3.4], plumes: [0.1, 0.7], fern: [1.7, 2.6], heather: [0.4, 0.8], reeds: [1, 0] };
/** Of every kind of ground what stands high on it: [kind, tufts on a tile of 62 m, how much it keeps to patches, their size, which patches]. */
export const TALL_GROWTH: Readonly<Partial<Record<BiomeId, readonly (readonly [kind: Tall, n: number, patch: number, patchM: number, salt: number])[]>>> = {
  meadow: [['tallgrass', 1500, 0.45, 12, 65]], downs: [['tallgrass', 1000, 0.6, 14, 65]], broadleaf: [['fern', 760, 0.5, 9, 65]], oldgrowth: [['fern', 1500, 0.4, 9, 65]],
  marsh: [['reeds', 1300, 0.65, 10, 65], ['tallgrass', 1300, 0.35, 9, 70]], mangrove: [['fern', 300, 0.7, 8, 75]], beach: [['tallgrass', 700, 0.9, 11, 65]], seacliff: [['heather', 900, 0.6, 6, 65], ['tallgrass', 900, 0.55, 10, 70]],
  heath: [['heather', 3000, 0.3, 13, 65], ['tallgrass', 900, 0.6, 11, 70]], alpine: [['tallgrass', 500, 0.65, 10, 70]], conifer: [['fern', 620, 0.6, 9, 75], ['heather', 700, 0.6, 9, 80]],
  taiga: [['tallgrass', 760, 0.6, 9, 65], ['heather', 600, 0.65, 9, 70]], tundra: [['heather', 2600, 0.35, 10, 65]], steppe: [['plumes', 2900, 0.35, 22, 65], ['tallgrass', 1900, 0.2, 15, 70]],
  scrub: [['tallgrass', 1100, 0.45, 9, 65]], savanna: [['tallgrass', 2600, 0.3, 14, 65]], dunes: [['tallgrass', 200, 0.92, 8, 60]], mesa: [['tallgrass', 620, 0.6, 8, 65]], oasis: [['reeds', 500, 0.8, 8, 65]],
  jungle: [['fern', 1700, 0.35, 8, 65]], gloam: [['fern', 800, 0.5, 9, 70], ['tallgrass', 900, 0.4, 10, 75]], blight: [['tallgrass', 1100, 0.5, 9, 65]], badlands: [['tallgrass', 460, 0.7, 7, 70]],
  rift: [['tallgrass', 1000, 0.6, 9, 65]], copperwood: [['fern', 520, 0.55, 9, 70]], greatwood: [['fern', 1300, 0.45, 9, 65]], greatglade: [['tallgrass', 1200, 0.5, 13, 65]], valemead: [['tallgrass', 1500, 0.45, 13, 65], ['fern', 640, 0.6, 12, 70]], larchwood: [['fern', 420, 0.6, 9, 75]],
  moorheath: [['heather', 5200, 0.12, 19, 65], ['plumes', 420, 0.55, 12, 70]], silvergrass: [['plumes', 3200, 0.25, 22, 65], ['tallgrass', 2300, 0.2, 15, 70], ['heather', 700, 0.7, 12, 75]],
  sheepdown: [['tallgrass', 1300, 0.45, 14, 65], ['fern', 260, 0.75, 10, 70]], chalkdown: [['tallgrass', 160, 0.8, 13, 65]], chalkcliff: [['heather', 380, 0.65, 6, 65], ['tallgrass', 140, 0.8, 10, 70]],
};
const TILE_M2 = 62 * 62;

/** Bushes one can sit in: how far they reach at their own size, and how much of somebody they hide. Ankle-high ones are none. */
const BUSHES: Readonly<Partial<Record<DressKind, readonly [r: number, hides: number]>>> = {
  thicket: [1.45, 1], hazel: [1.2, 1], laurel: [1.15, 1], bigleaf: [1.1, 0.9], gorse: [1.05, 0.9], dwarfpine: [1.4, 0.9], snowbush: [1, 0.85], thornbush: [1, 0.8], blightbush: [0.95, 0.75], cinderbush: [0.9, 0.7], drybush: [0.95, 0.6], sage: [0.85, 0.6],
  fernclump: [0.9, 0.6], papyrus: [0.8, 0.8], tussock: [0.6, 0.5], berrybush: [0.85, 0.4], heatherbush: [0.8, 0.4], sapling: [0.7, 0.4],
};
/** So far beyond its leaves one still has it before him. */
const BESIDE_M = 0.7;
export interface Bush { readonly x: number; readonly z: number; readonly r: number; readonly hides: number }
export type TreesOf = (cx: number, cz: number) => readonly ScatterProp[];
/** The bushes of one cell, those one can hide in. Some milliseconds: whoever asks keeps them. */
export function bushesIn(land: Land, cx: number, cz: number, trees: TreesOf): Bush[] {
  // The page leaves out what would stand in a house, in the street of a town, round a find or on a track (workshop.ts there).
  const finds = findCell(cx, cz).clearings, worn = wornIn(cx, cz), within = (l: readonly { x: number; z: number; r: number }[], d: DressProp, k: number, more: number): boolean => l.some((c) => (c.x - d.x) ** 2 + (c.z - d.z) ** 2 < (c.r * k + more) ** 2);
  const all: DressProp[] = [...dressCell(land, cx, cz, trees(cx, cz)).filter((d) => !within(finds, d, 1, 0.5) && !within(worn, d, 0.8, d.s * 0.6)), ...thicketCell(land, cx, cz, trees), ...hedgeCell(land, cx, cz), ...edgeCell(land, cx, cz, trees)].filter((d) => !builtOver(d.x, d.z));
  return all.flatMap((d) => { const b = BUSHES[d.kind]; return b ? [{ x: d.x, z: d.z, r: b[0] * d.s, hides: Math.min(1, b[1] * (0.45 + 0.6 * d.s)) }] : []; });
}

const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = newBiomeMix();
const around = (x: number, z: number, m: number, look: (cx: number, cz: number) => void): void => { for (let j = Math.floor((z - m) / CELL_M); j <= Math.floor((z + m) / CELL_M); j++) for (let i = Math.floor((x - m) / CELL_M); i <= Math.floor((x + m) / CELL_M); i++) look(i, j); };
/** How far in among trees a place lies: 0 in the open, 1 where a trunk stands every few paces. */
function amongTrees(x: number, z: number, trees: TreesOf, gone: Gone): number {
  let w = 0; around(x, z, 16, (cx, cz) => { for (const p of trees(cx, cz)) { if (p.h < 4 || p.r > p.h * 0.3) continue; const r = Math.min(16, 8 + p.h * 0.3), d = ((p.x - x) ** 2 + (p.z - z) ** 2) / (r * r); if (d < 1 && !gone(p.x, p.z, p.r)) w += (1 - d) * (1 - d) * 0.8; } }); return w;
}
/** Has what grew there had to make way for something somebody has built? */
export type Gone = (x: number, z: number, r: number) => boolean;
/** 0 in the open, 1 where nobody sees somebody who crouches before he stands over him. `bare`: metres to where feet or wheels keep everything short, a road, a yard. */
export function coverAt(land: Pick<Land, 'biomes' | 'road'>, x: number, z: number, trees: TreesOf, bushes: (cx: number, cz: number) => readonly Bush[], bare = Infinity, gone: Gone = () => false): number {
  const open = Math.min(land.road(x, z), bare), wood = amongTrees(x, z, trees, gone), inside = smooth(0.34, 1.15, wood), rim = smooth(0.004, 0.06, wood) * (1 - smooth(0.22, 0.66, wood));
  let thick = 0; land.biomes(x, z, mix);
  for (let m = 0; m < 3; m++) {
    const weight = m === 0 ? mix.wa : m === 1 ? mix.wb : mix.wc; if (weight < 0.02) continue;
    for (const [kind, n, patch, patchM, salt] of TALL_GROWTH[m === 0 ? mix.a : m === 1 ? mix.b : mix.c] ?? []) { const [deep, more] = SHADED[kind], from = patch * 0.62 * (1 - 0.7 * rim); thick += (n / TILE_M2) * WORTH[kind] * weight * smooth(from - 0.14, from + 0.14, patches(x, z, patchM, salt) + (1 - patch) * 0.3) * (1 + (deep - 1) * inside + more * rim); }
  }
  const grass = (1 - Math.exp(-thick)) * smooth(0.2, 2.4, open), trunks = 0.3 * inside; let bush = 0;
  around(x, z, 3, (cx, cz) => { for (const b of bushes(cx, cz)) { const d = hypot(b.x - x, b.z - z) - b.r; if (d < BESIDE_M && !gone(b.x, b.z, 0.3)) bush = Math.max(bush, b.hides * (d <= 0 ? 1 : 1 - d / BESIDE_M)); } });
  return 1 - (1 - grass) * (1 - trunks) * (1 - bush);
}
