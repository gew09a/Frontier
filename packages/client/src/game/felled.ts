import { CELL_M, type Structure } from '@frontier/shared';
import { nodeById, type CraftNode } from '@frontier/shared/crafts';
import { treesWait } from '@frontier/shared/frontline';
import { craftStore } from './craftStore.ts';
import { landBuilt } from './landCollision.ts';

/**
 * The trees I have cut down (shared/src/frontline/gear/trees.ts). They are gone for me alone, until they have grown again, and their stumps stand where they stood: so
 * nothing changes for the feet, and the server, for whom every tree still stands, stops me at the same spot. Like the pickets, something the picture asks for.
 */
treesWait(true);
const down = new Map<string, CraftNode>(), watching = new Set<(x: number, z: number) => void>();
let version = -1;
const spot = (n: CraftNode): { x: number; z: number; r: number } => ({ x: n.x, z: n.z, r: 0.05 });
export const felled = {
  /** Once per frame on the Far Shore: one of them. */
  work(): void {
    const now = performance.now();
    if (version !== craftStore.version || craftStore.due(now)) version = craftStore.version; else return;
    for (const [id, n] of down) if (craftStore.grown(id, now)) { down.delete(id); landBuilt(`felled:${id}`, null); for (const fn of watching) fn(n.x, n.z); }
    for (const id of Object.keys(craftStore.state.taken)) {
      if (down.has(id) || !id.includes('_t') || craftStore.grown(id, now)) continue;
      // Its square is not laid out yet: asked again as soon as something else is known.
      const n = nodeById(id); if (!n?.tree) { if (id.match(/_t-?\d+\.-?\d+\.\d+$/)) version = -1; continue; }
      down.set(id, n); landBuilt(`felled:${id}`, { colliders: [{ k: 'circle', x: n.x, z: n.z, r: n.tree.r, h: n.tree.h, tag: 'stump' }], clears: [spot(n)] });
      for (const fn of watching) fn(n.x, n.z);
    }
  },
  cell: (_cx: number, _cz: number): Structure[] => [],
  clears(cx: number, cz: number): { x: number; z: number; r: number }[] { return [...down.values()].filter((n) => Math.floor(n.x / CELL_M) === cx && Math.floor(n.z / CELL_M) === cz).map(spot); },
  reach: 1,
  watch(fn: (x: number, z: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
