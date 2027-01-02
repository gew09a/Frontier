import { CELL_M } from '../../continent/api.ts';
import type { Collider } from '../../world.ts';
import type { Structure } from '../../frontier/layout.ts';
import { neighborHere, onNear } from './here.ts';
import { NEAR_LANDS, nearAt } from './lands.ts';
import { forestCell, forgetForest } from './sights/forest.ts';
import { SIGHTS } from './sights/index.ts';
import { nearWalls } from './walls.ts';

/** What stands in one cell of 64 m (install.ts). */
export interface InCell { structures: Structure[]; clears: { x: number; z: number; r: number }[]; solids: Collider[] }
const KEPT = 600, kept = new Map<number, InCell>(), sights = new Map<string, Map<number, InCell>>(); let listens = false;
const cellOf = (v: number): number => Math.floor(v / CELL_M), keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
function sorted(id: string): Map<number, InCell> | null {
  const make = SIGHTS[id as keyof typeof SIGHTS]; if (!make) return null; const old = sights.get(id); if (old) return old;
  const out = new Map<number, InCell>(), into = (cx: number, cz: number): InCell => { const k = keyOf(cx, cz); let c = out.get(k); if (!c) out.set(k, c = { structures: [], clears: [], solids: [] }); return c; }, s = make();
  for (const q of s.structures) into(cellOf(q.x), cellOf(q.z)).structures.push(q);
  for (const c of s.solids) into(cellOf(c.x), cellOf(c.z)).solids.push(c);
  for (const c of s.clears) for (let x = cellOf(c.x - c.r - 2); x <= cellOf(c.x + c.r + 2); x++) for (let z = cellOf(c.z - c.r - 2); z <= cellOf(c.z + c.r + 2); z++) into(x, z).clears.push(c);
  sights.set(id, out); return out;
}
/** A cell with what the neighbors have of their own in it, worked out while their ground is here and kept for as long: their large things, and the walls of loose stone on the sheep hills of the Western Cape. */
export function withNear(cx: number, cz: number, had: InCell): InCell {
  const k = keyOf(cx, cz), old = kept.get(k); if (old) return old;
  if (!listens) { listens = true; onNear(() => { kept.clear(); sights.clear(); forgetForest(); }); }
  let c = had; const more = (m: InCell): void => { c = { structures: [...c.structures, ...m.structures], clears: [...c.clears, ...m.clears], solids: [...c.solids, ...m.solids] }; };
  for (const n of NEAR_LANDS) if (neighborHere(n.id)) { const m = sorted(n.id)?.get(k); if (m) more(m); }
  if (neighborHere('westcape') && nearAt((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M)?.id === 'westcape') { const walls = nearWalls(cx, cz); if (walls.length) more({ structures: walls, clears: walls.map(({ x, z }) => ({ x, z, r: 2.2 })), solids: [] }); }
  // The trees of the forest are worked out one by one, when somebody comes near them.
  if (neighborHere('forest')) { const m = forestCell(cx, cz); if (m) more(m as InCell); }
  if (c === had) return had;
  if (kept.size >= KEPT) kept.delete(kept.keys().next().value!); kept.set(k, c); return c;
}
