import { CELL_M } from '../../../continent/api.ts';
import { cos, sin } from '../../../exact.ts';
import type { Structure } from '../../../frontier/layout.ts';
import { FOOTPRINTS } from '../../../frontier/layout.ts';
import type { Collider } from '../../../world.ts';
import { neighborHere, onNear } from '../here.ts';
import { capeRails } from './boards.ts';
import { capeTowers, capeVillages } from './villages.ts';
import { POSTED, ROCKS, SOUTH_AT } from './south.ts';
import { capePort, capeWrecks, HORN, HULKS, HULL_ROOF, WEST_AT } from './west.ts';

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
  for (const [i, [kind, x, z, yaw]] of POSTED.entries()) { const g = { kind, x: x + SOUTH_AT[0], z: z + SOUTH_AT[1], yaw, s: 1, seed: i } as const; into(cell(g.x), cell(g.z)).structures.push(g); clear(g.x, g.z, 3); }
  for (const t of capeTowers()) { solid({ k: 'circle', ...t }); clear(t.x, t.z, t.r + 5); }
  for (const r of capeRails()) solid(r);
  return out;
}
function west(): Map<number, Filling> {
  const out = new Map<number, Filling>(), into = (cx: number, cz: number): Filling => { const k = keyOf(cx, cz); let c = out.get(k); if (!c) out.set(k, c = { structures: [], solids: [], clears: [] }); return c; };
  const clear = (x: number, z: number, r: number): void => { for (let cx = cell(x - r - 2); cx <= cell(x + r + 2); cx++) for (let cz = cell(z - r - 2); cz <= cell(z + r + 2); cz++) into(cx, cz).clears.push({ x, z, r }); }, solid = (c: Collider): void => { into(cell(c.x), cell(c.z)).solids.push(c); };
  for (const w of capeWrecks()) for (const p of w.parts) {
    const [L0, B0, D0] = HULKS[w.kind], L = L0 * w.size * (p.to - p.from), B = B0 * w.size, D = D0 * w.size, n = Math.max(1, Math.ceil(L / 11)), s = sin(p.yaw), c = cos(p.yaw), lean = Math.abs(p.heel), half = B * cos(lean) * 0.86 + D * sin(lean) * 0.34, off = -Math.sign(p.heel) * D * sin(lean) * 0.3;
    // Piece by piece along her, narrower where her bow is: nobody walks against air.
    for (let i = 0; i < n; i++) {
      const t = p.from + ((p.to - p.from) * (i + 0.5)) / n, v = ((i + 0.5) / n - 0.5) * L, k = t > 0.6 ? Math.max(0.22, 1 - ((t - 0.6) / 0.4) ** 1.6 * 0.85) : t < 0.1 ? 0.8 : 1, at = (u: number): readonly [number, number] => [p.x + c * u + s * v, p.z - s * u + c * v], h = Math.max(1.2, D * (w.bones ? 0.6 : 0.85)), box = (u: number, hx: number): void => { const [x, z] = at(u); solid({ k: 'box', x, z, hx, hz: L / n / 2, yaw: p.yaw, h, tag: 'cape_wreck' }); clear(x, z, hx + 2); };
      if (w.bones && B > 2) { box(B * k * 0.74, 0.35); box(-B * k * 0.74, 0.35); } else box(off, half * k);
    }
  }
  const { houses, lamps, goods } = capePort();
  for (const h of houses) { const [L, B] = HULL_ROOF[h.big ? 'big' : 'small']; solid({ k: 'box', x: h.x, z: h.z, hx: B * h.size * 0.96, hz: L * h.size * 0.46, yaw: h.yaw, h: 7, tag: 'cape_hull_house' }); clear(h.x, h.z, L * h.size * 0.5); }
  for (const [x, , z] of lamps) solid({ k: 'circle', x, z, r: 0.14, h: 1.5, tag: 'lamp_post' });
  for (const g of goods) { into(cell(g.x), cell(g.z)).structures.push(g); clear(g.x, g.z, 2.5); }
  solid({ k: 'circle', x: HORN.x + WEST_AT[0], z: HORN.z + WEST_AT[1], r: 2.6, h: 6, tag: 'cape_horn' }); clear(HORN.x + WEST_AT[0], HORN.z + WEST_AT[1], 12);
  return out;
}
const MAKE: Readonly<Record<string, () => Map<number, Filling>>> = { southcape: south, westcape: west };
/** Null where there is nothing of theirs. */
export function capeCell(zone: string, cx: number, cz: number): CapeCell | null {
  const make = MAKE[zone]; if (!make || !neighborHere(zone)) return null;
  if (!listens) { listens = true; onNear((_t, n) => { sorted.delete(n.id); }); }
  let all = sorted.get(zone); if (!all) sorted.set(zone, all = make()); return all.get(keyOf(cx, cz)) ?? null;
}
/** Is somebody's house, tower or ship so near that nothing wild lies down there? In the villages on the rocks there is nothing wild at all. */
export function capeTaken(zone: string | undefined, x: number, z: number, by: number): boolean {
  if (!zone || !MAKE[zone]) return false; const c = capeCell(zone, cell(x), cell(z)); if (c?.clears.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + by) ** 2)) return true;
  return zone === 'southcape' && (ROCKS.some((q) => (q.x + SOUTH_AT[0] - x) ** 2 + (q.z + SOUTH_AT[1] - z) ** 2 < (q.long + 10) ** 2) || capeVillages().some((v) => (v.x - x) ** 2 + (v.z - z) ** 2 < v.reach ** 2));
}
