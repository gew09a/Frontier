import type * as THREE from 'three';
import { carver, type HouseSpec } from '../carpentry.ts';
import type { Paint } from '../../../materials/geo/index.ts';
import { part, type Prop } from '../prop.ts';
import { KIT, type KitId } from '../structures.ts';
import { joiner } from '../../../materials/kitPage.ts';
import { Heap, parts as load } from './heap.ts';
import { house } from './house.ts';
import { barrels, bench, cart, crates, fence, lampPost, well, woodpile } from './things.ts';

/** What is put together from carved parts instead of from boxes. Whoever is not in these lists is built as ever. */
const THINGS: Readonly<Partial<Record<KitId, (h: Heap, v: number) => void>>> = { barrels, crates, cart, fence, lamp_post: lampPost, well, bench };
/** Houses: they are asked what they are to be like as ever, and what they have besides four walls and a roof stays as it was. `true`: that goes, too. */
const HOUSES: Readonly<Record<string, boolean>> = { cottage: true, longhouse: true, townhouse: false, gable_house: false, fine_house: false, inn: false, store: false, storehouse: false, guildhall: false, armory: false, watch_house: false, warehouse: false, stables: false, harbour_house: false };
/** The file, once; from then on whoever makes models asks here first. */
export const parts = async (): Promise<void> => { await load(); joiner.carved = (k, v, d) => carved(k as KitId, v, d); };
export const triangles = new Map<string, unknown>();
export function carved(kind: KitId, v: number, d: 0 | 1): THREE.BufferGeometry | null {
  const t0 = performance.now(), h = new Heap(d === 1, v * 131 + kind.length * 17 + 5), thing = THINGS[kind], bare = HOUSES[kind.replace(/_open$/, '')];
  if (thing) thing(h, v);
  else if (bare !== undefined) {
    // Where it is asked for a house it gets four points instead; wherever they are carried and however turned, there the house belongs.
    const told: HouseSpec[] = [], E = 0.01; let all: Prop = [];
    carver.told = (o) => { told.push(o); return [part({ p: [0, 0, 0, E, 0, 0, 0, E, 0, 0, 0, E], f: [0, 1, 2, 0, 2, 3], g: [0, 1] }, { c: '#000000', mark: told.length - 1 } as Paint)]; };
    try { all = KIT[kind].build(v, d); } finally { carver.told = null; }
    const markOf = (q: Prop[number]): number | undefined => (q.paint as { mark?: number }).mark, marks = all.filter((q) => markOf(q) !== undefined); if (!marks.length) return null;
    for (const q of marks) { const p = q.poly.p; h.home = (x, y, z) => [0, 1, 2].map((c) => p[c]! + ((p[3 + c]! - p[c]!) * x + (p[6 + c]! - p[c]!) * y + (p[9 + c]! - p[c]!) * z) / E) as [number, number, number]; house(h, told[markOf(q)!]!); h.over = null; h.frame = null; h.home = null; }
    if (kind.startsWith('cottage') && d === 0) woodpile(h, -3.32, -1.2); if (!bare) h.old(all.filter((q) => markOf(q) === undefined));
  } else return null;
  const g = h.build(); triangles.set(`${kind}:${v}:${d}`, [h.triangles, d ? 0 : JSON.stringify(h.of), Math.round(performance.now() - t0)]); (globalThis as { __carved?: unknown }).__carved = Object.fromEntries(triangles); if (performance.now() - t0 > 60) console.info(`carved ${kind} ${v} ${d}: ${h.triangles} triangles, ${Math.round(performance.now() - t0)} ms`); return g;
}
