import type * as THREE from 'three';
import { GROWTH_KINDS } from '@frontier/shared';
import { carver, type Told } from '../carpentry.ts';
import { known, making, rotate, xf } from '../../../materials/geo/index.ts';
import { part } from '../prop.ts';
import { KIT, type KitId } from '../structures.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { carve } from './carve.ts';
import type { RawPage } from './glb.ts';
import { Heap, parts as load, wear } from './heap.ts';
import { angel, barrels, bench, cart, crates, fence, lampPost, statue, waystone, well, woodpile } from './things.ts';

/** What is put together by hand out of carved parts. Everything else goes through carve.ts, whoever built it. */
const THINGS: Readonly<Partial<Record<KitId, (h: Heap, v: number) => void>>> = { barrels, crates, cart, fence, lamp_post: lampPost, bench, statue, angel_statue: angel };
/** Whose upright stones have been written on. */
const SIGNS = /grave|stone$|stones$|shrine|waystone|cairn|barrow|stele|menhir/;
/** Not made by anybody's hands: it grew, or it lay there. */
const WILD: ReadonlySet<string> = new Set([...GROWTH_KINDS, 'tree', 'pine', 'deadtree', 'boulder', 'obsidian', 'bush', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree', 'cliff', 'bramble', 'hedge', 'high_hedge', 'topiary', 'fallen_oak', 'ivy', 'flower_bed', 'field', 'crop_row', 'grain', 'lavender', 'stook', 'bones', 'bone_pile', 'cocoon', 'web_wall', 'web_veil', 'web_gate', 'silk_shroud', 'silk_tree', 'thorn_wall', 'thorn_arch', 'leaf_drift', 'tall_fern', 'candle_cluster', 'campfire', 'ringed_trunk', 'named_tree', 'gold_tree', 'great_stump', 'moth_tree', 'root_plate', 'driftwood', 'cut_face', 'peat_bank', 'reed_stand']);
/** The shapes, once; from then on whoever makes models asks here first. */
export const shapes = async (): Promise<void> => { await load(); joiner.carved = (k, v, d) => carved(k as KitId, v, d); };
/** Shapes and page: for whoever has no helper. */
export const parts = async (): Promise<void> => { await shapes(); await wear(); };
/** The page as it can be handed over. */
export const pages = async (): Promise<[RawPage, RawPage]> => (await load()).pages();
export { goodsOf, type RawPage } from './glb.ts';
export { wear };
export function carved(kind: KitId, v: number, d: 0 | 1): THREE.BufferGeometry | null {
  if (WILD.has(kind) || /_rooms?$|_in$/.test(kind)) return null;
  const h = new Heap(d === 1, v * 131 + kind.length * 17 + 5), thing = THINGS[kind]; if (thing) { thing(h, v); return h.build(); }
  const told: Told[] = []; let share: number;
  making.on = true; carver.told = (t, p = [0, 0, 0], yaw = 0) => { told.push(t); return [part(known({ p: [], f: [], g: [] }, { as: 'told', size: [1, 1, 1], told: told.length - 1, at: (x, y, z) => { const q = rotate([x, y, z], [0, yaw, 0]); return [q[0] + p[0], q[1] + p[1], q[2] + p[2]]; } }), { c: '#000000' })]; };
  try { const prop = KIT[kind].build(v, d); making.on = false; carver.told = null; if (kind === 'waystone') { waystone(h); share = 1; h.old(prop.slice(2, 4)); } else if (kind === 'well') { well(h); share = 1; h.old(prop.slice(1, 2).map((q) => part(xf(q.poly, { s: [0.93, 1, 0.93], p: [0, -0.36, 0] }), q.paint))); } else share = carve(h, prop, told, SIGNS.test(kind)); } finally { making.on = false; carver.told = null; }
  if (share < 0.02) return null;
  if (kind.startsWith('cottage') && d === 0) woodpile(h, -3.32, -1.2);
  return h.build();
}
