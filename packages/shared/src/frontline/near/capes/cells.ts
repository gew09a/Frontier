import { CELL_M } from '../../../continent/api.ts';
import type { Structure } from '../../../frontier/layout.ts';
import { FOOTPRINTS } from '../../../frontier/layout.ts';
import type { Collider } from '../../../world.ts';
import { neighborHere, onNear } from '../here.ts';
import { capeRails } from './boards.ts';
import { capeTowers, capeVillages } from './villages.ts';

/** What stands in one cell of the two capes: what is drawn like anything else (`structures`), what is only bumped into because the page draws it as one large thing (`solids`), and where nothing grows. */
export interface CapeCell { readonly structures: readonly Structure[]; readonly solids: readonly Collider[]; readonly clears: readonly { x: number; z: number; r: number }[] }
interface Filling { structures: Structure[]; solids: Collider[]; clears: { x: number; z: number; r: number }[] }
const sorted = new Map<string, Map<number, Filling>>(), cell = (v: number): number => Math.floor(v / CELL_M), keyOf = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096; let listens = false;
function south(): Map<number, Filling> {
  const out = new Map<number, Filling>(), into = (cx: number, cz: number): Filling => { const k = keyOf(cx, cz); let c = out.get(k); if (!c) out.set(k, c = { structures: [], solids: [], clears: [] }); return c; };
  const clear = (x: number, z: number, r: number): void => { for (let cx = cell(x - r - 2); cx <= cell(x + r + 2); cx++) for (let cz = cell(z - r - 2); cz <= cell(z + r + 2); cz++) into(cx, cz).clears.push({ x, z, r }); }, solid = (c: Collider): void => { into(cell(c.x), cell(c.z)).solids.push(c); };
  for (const v of capeVillages()) {
    for (const h of v.houses) { const f = FOOTPRINTS[h.kind]; if (f.k === 'box') solid({ k: 'box', x: h.x, z: h.z, hx: f.hx, hz: f.hz, yaw: h.yaw, h: f.h, tag: h.kind }); clear(h.x, h.z, 6.4); }
    for (const [x, , z] of v.lamps) { solid({ k: 'circle', x, z, r: 0.14, h: 1.5, tag: 'lamp_post' }); clear(x, z, 1.4); }
    for (const g of v.goods) { into(cell(g.x), cell(g.z)).structures.push(g); clear(g.x, g.z, 2); }
    clear(v.x, v.z, v.high ? 16 : 10);
  }
  for (const t of capeTowers()) { solid({ k: 'circle', ...t }); clear(t.x, t.z, t.r + 5); }
  for (const r of capeRails()) solid(r);
  return out;
}
const MAKE: Readonly<Record<string, () => Map<number, Filling>>> = { southcape: south };
/** Null where there is nothing of theirs. */
export function capeCell(zone: string, cx: number, cz: number): CapeCell | null {
  const make = MAKE[zone]; if (!make || !neighborHere(zone)) return null;
  if (!listens) { listens = true; onNear((_t, n) => { sorted.delete(n.id); }); }
  let all = sorted.get(zone); if (!all) sorted.set(zone, all = make()); return all.get(keyOf(cx, cz)) ?? null;
}
