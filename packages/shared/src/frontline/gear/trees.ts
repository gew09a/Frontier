import { onNear } from '../near/here.ts';
import type { MaterialDef } from '../../crafts/types.ts';
import { standingNodes, type CraftNode, type NodeCountry } from '../../crafts/nodes.ts';
import { cellGround, cellIsKnown } from '../../continent/ground.ts';
import { contSites, regionAt } from '../../continent/index.ts';
import type { ScatterProp } from '../../frontier/layout.ts';
import { hashString } from '../../rng.ts';
import { LAND_GOODS } from './goods/index.ts';
import { FRONT_MATERIALS } from './materials.ts';

/**
 * Trees that stand there and are cut down where they stand. No list of them: the forest itself says which (growthCell.ts), the same on the server and on the page,
 * so a wood drawn anew has timber in it. Not every tree: a slim one is felled by one person with whatever he has, one twice as stout gives twice as much, and what
 * is thicker than that stays. Whoever has felled one has a stump there until it has grown again; for everybody else the tree still stands, as with every vein.
 */
export const TREES = {
  /** Metres of trunk, up to which it is slim, and up to which it can be felled at all: firs and their like, and broad ones. */ fir: [0.5, 0.6], broad: [0.66, 0.82],
  /** So many in a square of 64 m, or the wood would be full of them. */ most: 8,
} as const;
const FIRS = /^(spruce|fir|larch|pine|seapine|stormpine|snowfir)$/, BROAD = /^(birch|beech|oak|mossoak|chestnut|fieldelm|poplar|rowan|willow|bogcypress|tundrabirch|tree)$/;
/** What the wood of a country is: its own, else what else lies about in it, else that of the first shore. */
const timbers = new Map<string, MaterialDef>();
function timberOf(country: string): MaterialDef {
  let m = timbers.get(country);
  if (!m) {
    const all = FRONT_MATERIALS.filter((q) => q.family === 'timber'), also = LAND_GOODS.flatMap((g) => (g.also as Readonly<Record<string, readonly string[]>> | undefined)?.[country] ?? []);
    m = (all.find((q) => q.region === country) ?? all.find((q) => also.includes(q.id)) ?? all[0]!) as MaterialDef; timbers.set(country, m);
  }
  return m;
}
/** How much of it one gets: once, twice, or not at all. */
export function stoutness(p: Pick<ScatterProp, 'kind' | 'r'>): 0 | 1 | 2 {
  const of = FIRS.test(p.kind) ? TREES.fir : BROAD.test(p.kind) ? TREES.broad : null;
  return !of || p.r > of[1] ? 0 : p.r > of[0] ? 2 : 1;
}
let waits = false;
/** The page never works a square out for this alone: it has them soon enough from whoever draws them. */
export const treesWait = (on: boolean): void => { waits = on; };
let known: { of: unknown; cells: Map<string, readonly CraftNode[]> } | null = null;
onNear(() => { known = null; });
const NONE: readonly CraftNode[] = [];
export function treesInCell(cx: number, cz: number): readonly CraftNode[] {
  if (known?.of !== contSites()) known = { of: contSites(), cells: new Map() };
  const key = `${cx},${cz}`, had = known.cells.get(key); if (had) return had;
  if (waits && !cellIsKnown(cx, cz)) return NONE;
  const all = cellGround(cx, cz).scatter.flatMap((p, i) => { const n = stoutness(p); return n ? [{ p, i, n, luck: hashString(`tree ${key} ${i}`) }] : []; }).sort((a, b) => a.luck - b.luck).slice(0, TREES.most);
  const out = all.flatMap(({ p, i, n, luck }): CraftNode[] => {
    const country = regionAt(p.x, p.z); if (country === null) return [];
    const material = timberOf(country); return [{ id: `${country}:${material.id}_t${cx}.${cz}.${i}`, material, country: country as NodeCountry, zone: 'continent', x: p.x, z: p.z, yaw: p.yaw, size: 1, seed: luck, tree: { r: p.r, h: p.h, gives: n } }];
  });
  if (known.cells.size > 4000) known.cells.clear();
  known.cells.set(key, out); return out;
}
const ID = /_t(-?\d+)\.(-?\d+)\.\d+$/;
standingNodes(treesInCell, (id) => { const m = ID.exec(id); return m ? treesInCell(Number(m[1]), Number(m[2])).find((n) => n.id === id) : undefined; });
