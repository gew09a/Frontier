import { setFloors, type Built } from '../continent/collision.ts';
import type { Collider } from '../world.ts';
import { CELL_M } from '../continent/api.ts';
import { cellScatter, contHeight, contSites, setCellSource } from '../continent/index.ts';
import { structureColliders, type Structure } from '../frontier/layout.ts';
import { clearOfGiants, giantColliders, openGiants } from '../realm/giants/index.ts';
import { restOf } from '../sense/lean.ts';
import { FRONT_GIANTS, frontNieces } from './giants.ts';
import { withNear, type InCell } from './near/cell.ts';
import { NEAR_ON } from './near/switch.ts';
import { nearAt } from './near/lands.ts';
import { forestFloor } from './near/sights/forestHeld.ts';
import { capeCell, type CapeCell } from './near/capes/cells.ts';
import { capeFloor } from './near/capes/boards.ts';

/**
 * What stands on the Far Shore and never changes while the game runs: the camp's fixed things, ruins, what lies by the
 * road. Whoever has some calls `standing` while the modules are loaded; server, page and helper threads then have the
 * same walls and the same clearings. What comes and goes with the war is put up by `buildOn` and `landBuilt` instead,
 * with `builtOf` for both sides.
 */
export interface Standing { id: string; structures: readonly Structure[]; /** Circles in which nothing grows. */ clears: readonly { x: number; z: number; r: number }[]; /** What one does not walk through and what is drawn by somebody else: a tent one can set fire to (jobs/). */ solids?: readonly Collider[] }
const sources = new Map<string, () => Standing>();
let sorted: Map<number, InCell> | null = null;
/** `make` is asked once the land is there: it may measure the ground. */
export function standing(id: string, make: () => Omit<Standing, 'id'>): void { sources.set(id, () => ({ id, ...make() })); sorted = null; }

const NOTHING: InCell = { structures: [], clears: [], solids: [] };
const cellOf = (v: number): number => Math.floor(v / CELL_M), keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096;
function sort(): NonNullable<typeof sorted> {
  const out: NonNullable<typeof sorted> = new Map(), into = (cx: number, cz: number) => { const k = keyOf(cx, cz); let c = out.get(k); if (!c) out.set(k, c = { structures: [], clears: [], solids: [] }); return c; };
  for (const make of sources.values()) {
    const s = make();
    for (const q of s.structures) into(cellOf(q.x), cellOf(q.z)).structures.push(q);
    for (const c of s.solids ?? []) into(cellOf(c.x), cellOf(c.z)).solids.push(c);
    for (const c of s.clears) for (let x = cellOf(c.x - c.r - 2); x <= cellOf(c.x + c.r + 2); x++) for (let z = cellOf(c.z - c.r - 2); z <= cellOf(c.z + c.r + 2); z++) into(x, z).clears.push(c);
  }
  return out;
}
/** Villages, towers and wrecks of the two capes (near/capes). */
const caped = new Map<number, { had: InCell; of: CapeCell; all: InCell }>(), KEPT = 600;
function withCape(cx: number, cz: number, had: InCell): InCell {
  const zone = nearAt((cx + 0.5) * CELL_M, (cz + 0.5) * CELL_M)?.id, of = zone ? capeCell(zone, cx, cz) : null; if (!of) return had;
  const k = keyOf(cx, cz), old = caped.get(k); if (old?.had === had && old.of === of) return old.all;
  const all = { structures: [...had.structures, ...of.structures], clears: [...had.clears, ...of.clears], solids: [...had.solids, ...of.solids] };
  if (caped.size >= KEPT) caped.delete(caped.keys().next().value!); caped.set(k, { had, of, all }); return all;
}
/** What stands in one cell of 64 m, for whoever draws it. */
export const frontCell = (cx: number, cz: number): { readonly structures: readonly Structure[]; readonly clears: readonly { x: number; z: number; r: number }[]; readonly solids: readonly Collider[] } => { const c = (sorted ??= sort()).get(keyOf(cx, cz)) ?? NOTHING; return NEAR_ON ? withCape(cx, cz, withNear(cx, cz, c)) : c; };
/** The walls of a list of structures and the room they want: one answer for `buildOn` on the server and `landBuilt` on the page. */
export const builtOf = (structures: readonly Structure[], clears: readonly { x: number; z: number; r: number }[] = []): Built => ({ colliders: structureColliders(structures, restOf(contHeight)), clears: clears.map(({ x, z, r }) => ({ x, z, r })) });

let done: unknown = null;
/** Once the land is there, before anybody sets foot on it: on the server, in the page and in every helper thread. */
export function settleFrontline(): void {
  if (done === contSites()) return;
  done = contSites(); sorted = null; if (NEAR_ON) setFloors((x, z) => Math.max(capeFloor(x, z), forestFloor(x, z))); openGiants(contHeight, [], FRONT_GIANTS, frontNieces);
  setCellSource((cx, cz) => {
    const trees = clearOfGiants(cellScatter(cx, cz), cx, cz), { structures, clears, solids } = frontCell(cx, cz), walls = [...structureColliders(structures, restOf(contHeight)), ...solids], legs = giantColliders(cx, cz);
    return { scatter: clears.length ? trees.filter((t) => !clears.some((c) => (c.x - t.x) ** 2 + (c.z - t.z) ** 2 < (c.r + t.r) ** 2)) : trees, colliders: legs.length ? [...walls, ...legs] : walls };
  });
}
