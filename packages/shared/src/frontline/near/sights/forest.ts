import { contHeight, contRoads } from '../../../continent/index.ts';
import type { Collider } from '../../../world.ts';
import { treeForm, treeWalls, type Tree, type TreeForm } from '../forest/form.ts';
import { FOREST_TREES } from './forestLaid.ts';
import type { Sights } from './types.ts';

/**
 * The Giant Forest: trunks fifty to sixty metres thick, crowns three hundred metres up. They stand on their roots like bridges on their legs: one walks between them and under them, and two stand right over a road. Where they stand is drawn with the
 * land (scripts/worldgen/nearby/forest.py), how each is built follows from her name and shape (near/forest/form.ts).
 */
export { FOREST_TREES } from './forestLaid.ts';
/** Nothing of the wood grows where her own roots are. */
const HALL = 0.86;
let forms: TreeForm[] | null = null;
/** All of them, standing on the ground as it is: once the zone's land is here. */
export const forestForms = (): readonly TreeForm[] => (forms ??= FOREST_TREES.map((t) => { const near = contRoads().flatMap((r) => r.points).filter((p) => Math.abs(p.x - t.x) < 150 && Math.abs(p.z - t.z) < 150); return treeForm(t, contHeight, (x, z) => { let d = 1e3; for (const p of near) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; }); }));
export const forgetForest = (): void => { forms = null; };
/** One of them without the land she stands on: for whoever sees her from afar, or from a neighbor's. Her roots go down into the ground at once, whichever way it falls. */
export const farForm = (t: Tree): TreeForm => treeForm(t, (x, z) => t.y - 0.5 * Math.max(0, Math.hypot(x - t.x, z - t.z) - 34));
export function forestSights(): Sights {
  forms = null; const solids: Collider[] = [], clears: { x: number; z: number; r: number }[] = [];
  for (const f of forestForms()) {
    clears.push({ x: f.giant.x, z: f.giant.z, r: HALL * f.giant.thick });
    let last: { x: number; z: number; r: number } | null = null;
    for (const w of treeWalls(f, contHeight)) { if (last && Math.hypot(w.x - last.x, w.z - last.z) < 0.22 * Math.min(w.r, last.r)) continue; solids.push({ k: 'circle', ...w, tag: 'giant' }); if (w.r > 1) clears.push({ x: w.x, z: w.z, r: w.r + 1.6 }); last = w; }
  }
  return { structures: [], clears, solids };
}
