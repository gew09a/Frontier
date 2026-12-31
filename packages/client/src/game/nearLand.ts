import { CELL_M, landFrom } from '@frontier/shared';
import { NEAR_LANDS, NEAR_M, NEAR_REST_MS, neighborHere, nearArrives, nearAt, nearLeaves, onNear, metersTo, type NearLand } from '@frontier/shared/frontline';
import { ensureLand, fetchNeighbor } from '../net/land.ts';
import { landLabour } from '../render/env/continent/shared-labour.ts';
import { landCollision } from './landCollision.ts';

/**
 * The neighbors of the coast on this page (docs/worldgen.md, "Land by place"): fetched when he comes near a border, unpacked by the helper, and given up again when he has long been far
 * away. Nobody notices: the ground is there a kilometre and a half before his feet are. Should the line be so slow that it is not, he stops at the border until it is (`mayGo`), and since
 * the server is told of no step he has not made there is nothing to put right afterwards.
 */
const coming = new Map<string, Promise<void>>(), away = new Map<string, number>();
const LOOK_MS = 500, AGAIN_MS = 4000; let next = 0;
if (NEAR_LANDS.length) onNear((there) => { landCollision().renew((cx, cz) => there((cx - 1) * CELL_M, (cz - 1) * CELL_M, (cx + 2) * CELL_M, (cz + 2) * CELL_M)); });

function bring(n: NearLand): Promise<void> {
  let p = coming.get(n.id); if (p) return p;
  const done = (async () => {
    await ensureLand();
    // Without a helper this side does it alone: a hitch of a tenth of a second, as everything has there.
    for (;;) try { nearArrives(n.id, landFrom(await landLabour().bring(n.id) ?? await fetchNeighbor(n.id))); return; } catch (err) { console.warn(`${n.name} could not be fetched:`, err); await new Promise((r) => { setTimeout(r, AGAIN_MS); }); }
  })().finally(() => { coming.delete(n.id); });
  coming.set(n.id, p = done); return p;
}
/** Once per picture on the continent. */
export function lookForNeighbors(x: number, z: number): void {
  if (NEAR_LANDS.length === 0) return; const now = performance.now(); if (now < next) return; next = now + LOOK_MS;
  for (const n of NEAR_LANDS) {
    const m = metersTo(n, x, z), here = neighborHere(n.id);
    if (m < NEAR_M.page) { away.delete(n.id); if (!here) void bring(n); }
    else if (here && m > NEAR_M.leave) { const since = away.get(n.id) ?? now; away.set(n.id, since); if (now - since > NEAR_REST_MS) { away.delete(n.id); void landLabour().bring(n.id, true); nearLeaves(n.id); } }
  }
}
/** Whoever arrives in the middle of one, or right before it, waits behind the cover until it is there. Null: nothing to wait for. */
export function neighborsFor(at: { x: number; z: number }, within = 200): Promise<void> | null {
  const l = NEAR_LANDS.filter((n) => metersTo(n, at.x, at.z) < within && !neighborHere(n.id)); return l.length === 0 ? null : Promise.all(l.map(bring)).then(() => {});
}
/** May he take a step this way? Not over a border behind which nothing is there yet. */
export function mayGo(x: number, z: number, dx: number, dz: number): boolean {
  if (NEAR_LANDS.length === 0) return true; const n = nearAt(x + dx * 3, z + dz * 3); return n === null || neighborHere(n.id);
}
