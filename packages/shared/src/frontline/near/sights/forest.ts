import { CELL_M } from '../../../continent/api.ts';
import { contHeight, contRoads } from '../../../continent/index.ts';
import type { Collider } from '../../../world.ts';
import { cos, hypot, sin } from '../../../exact.ts';
import { hashString, mulberry32 } from '../../../rng.ts';
import { treeForm, treeWalls, type Tree, type TreeForm } from '../forest/form.ts';
import { FOREST_TREES } from './forestLaid.ts';
import type { Sights } from './types.ts';

/**
 * The Giant Forest: trunks fifty to sixty metres thick, crowns three hundred metres up. They stand on their roots like bridges on their legs: one walks between them and under them, and two stand right over a road. Where they stand is drawn with the
 * land (scripts/worldgen/nearby/forest.py), how each is built follows from her name and shape (near/forest/form.ts).
 */
export { FOREST_TREES } from './forestLaid.ts';
export { FOREST_SPOTS } from './forestSpots.ts';
/** Nothing of the wood grows where her own roots are. */
const HALL = 0.86, /** Further than this from her middle nothing of a tree is in anybody's way. */ REACH_M = 168, ROOM = 32;
/** Where houses stand, and what the Vhar have cleared: no small tree there. Middle and metres. */
const KEPT_FREE: readonly (readonly [x: number, z: number, r: number])[] = [[6330, 2640, 116], [5170, 4600, 110], [6750, 3815, 60]];
interface Standing { readonly form: TreeForm; walls: Collider[] | null }
const standing = new Map<string, Standing>(); let roads: Map<number, { x: number; z: number }[]> | null = null;
const square = (x: number, z: number): number => Math.floor(x / ROOM) * 4096 + Math.floor(z / ROOM);
/** Metres to the nearest road, if one is nearer than thirty. */
function toRoad(x: number, z: number): number {
  if (!roads) { roads = new Map(); for (const r of contRoads()) for (const p of r.points) { const k = square(p.x, p.z), l = roads.get(k); if (l) l.push(p); else roads.set(k, [p]); } }
  let d = 1e6; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of roads.get(square(x + i * ROOM, z + j * ROOM)) ?? []) d = Math.min(d, (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)); return Math.sqrt(d);
}
const standingOf = (t: Tree): Standing => { let s = standing.get(t.id); if (!s) standing.set(t.id, s = { form: treeForm(t, contHeight, toRoad), walls: null }); return s; };
/** One of them on the ground as it is, once the zone's land is here. Each for herself and only when somebody asks: to find the ground under all of them at once takes half a second. */
export const forestForm = (t: Tree): TreeForm => standingOf(t).form;
export const forgetForest = (): void => { standing.clear(); feet.clear(); };
/** One of them without the land she stands on: for whoever sees her from afar, or from a neighbor's. Her roots go down into the ground at once, whichever way it falls. */
export const farForm = (t: Tree): TreeForm => treeForm(t, (x, z) => t.y - 0.5 * Math.max(0, Math.hypot(x - t.x, z - t.z) - 34));
/** Ordinary trees, twelve to eighteen metres high, round the foot of a great one: they stand between her roots and do not reach to her knee. The same for everybody, by her name. */
export interface FootTree { readonly x: number; readonly y: number; readonly z: number; readonly high: number }
const TRUNK_M = 0.55, feet = new Map<string, readonly FootTree[]>();
export function footTrees(t: Tree): readonly FootTree[] {
  const had = feet.get(t.id); if (had) return had; const out: FootTree[] = []; if (t.shape === 'stump') return out; const roots = treeWalls(standingOf(t).form, contHeight), rng = mulberry32(hashString(`foot ${t.id}`));
  for (let i = 0; i < 40 && out.length < 11; i++) {
    const a = rng() * 6.2832, d = t.thick * (0.66 + 0.75 * rng()), x = t.x + sin(a) * d, z = t.z + cos(a) * d, high = 12 + 6 * rng(), y = contHeight(x, z);
    if (y < 1 || toRoad(x, z) < 8 || KEPT_FREE.some(([X, Z, r]) => hypot(x - X, z - Z) < r) || roots.some((w) => hypot(w.x - x, w.z - z) < w.r + 2.6) || out.some((o) => hypot(o.x - x, o.z - z) < 9)) continue; out.push({ x, y, z, high });
  }
  feet.set(t.id, out); return out;
}
export function forestWalls(t: Tree): readonly Collider[] {
  const s = standingOf(t); if (s.walls) return s.walls; const out: Collider[] = []; let last: { x: number; z: number; r: number } | null = null;
  for (const w of treeWalls(s.form, contHeight)) { if (last && Math.hypot(w.x - last.x, w.z - last.z) < 0.22 * Math.min(w.r, last.r)) continue; out.push({ k: 'circle', ...w, tag: 'giant' }); last = w; }
  for (const q of footTrees(t)) out.push({ k: 'circle', x: q.x, z: q.z, r: TRUNK_M, h: q.high, tag: 'giant' }); return (s.walls = out);
}
/** What of them stands in one cell of 64 m, and where nothing grows in it. */
export function forestCell(cx: number, cz: number): Sights | null {
  const x = (cx + 0.5) * CELL_M, z = (cz + 0.5) * CELL_M, half = CELL_M / 2; let solids: Collider[] | null = null; const clears: { x: number; z: number; r: number }[] = [];
  const touches = (c: { x: number; z: number; r: number }): boolean => Math.abs(c.x - x) < half + c.r + 2 && Math.abs(c.z - z) < half + c.r + 2;
  for (const t of FOREST_TREES) {
    if (Math.abs(t.x - x) > REACH_M + half || Math.abs(t.z - z) > REACH_M + half) continue; solids ??= []; const hall = { x: t.x, z: t.z, r: HALL * t.thick }; if (touches(hall)) clears.push(hall);
    for (const w of forestWalls(t) as readonly (Collider & { k: 'circle' })[]) { if (Math.floor(w.x / CELL_M) === cx && Math.floor(w.z / CELL_M) === cz) solids.push(w); if (w.r > 1 && touches(w)) clears.push({ x: w.x, z: w.z, r: w.r + 1.6 }); }
  }
  return solids && { structures: [], clears, solids };
}
