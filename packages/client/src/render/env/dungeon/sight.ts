import { type DungeonDef, type DungeonGround } from '@frontier/shared';
import { boxOf } from './flat.ts';

/**
 * Which rooms can be seen from which. Rays across the floor plan, once: a room that no ray reaches is not
 * drawn while one stands there. A ray also has to pass under the ceilings and over the floors on its way:
 * a door shows a piece of the next room, not everything that rises behind it.
 */
export function* sightSteps(def: DungeonDef, g: DungeonGround): Generator<number, ReadonlyMap<string, ReadonlySet<string>>> {
  const pts = new Map<string, [number, number][]>();
  for (const r of def.rooms) {
    const list: [number, number][] = [];
    for (const f of def.floors) {
      if (f.room !== r.id) continue;
      const b = boxOf(f.shape), nx = Math.max(2, Math.min(7, Math.ceil((b.x1 - b.x0) / 3))), nz = Math.max(2, Math.min(7, Math.ceil((b.z1 - b.z0) / 3)));
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = b.x0 + 0.15 + ((b.x1 - b.x0 - 0.3) * i) / (nx - 1), z = b.z0 + 0.15 + ((b.z1 - b.z0 - 0.3) * k) / (nz - 1); if (g.roomAt(x, z)?.id === r.id) list.push([x, z]); }
    }
    pts.set(r.id, list);
  }
  const out = new Map<string, Set<string>>(def.rooms.map((r) => [r.id, new Set([r.id])]));
  // Rooms that touch are always both there: one stands in the doorway sooner than a ray finds it.
  for (const r of def.rooms) for (const [x, z] of pts.get(r.id)!) for (const [dx, dz] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]] as const) { const o = g.roomAt(x + dx, z + dz); if (o) { out.get(r.id)!.add(o.id); out.get(o.id)!.add(r.id); } }
  const topAt = (x: number, z: number): number => { const r = g.roomAt(x, z); return r ? (r.roof === 'open' ? 60 : r.top + (r.roof === 'timber' ? 4 : 0)) : -99; };
  const clear = (a: readonly [number, number], b: readonly [number, number]): boolean => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6), from = g.height(a[0], a[1]) + 2.6, low = g.height(b[0], b[1]) + 0.6, high = Math.min(topAt(b[0], b[1]) - 0.4, from + 14);
    // To the floor over there, and to its ceiling: either will do.
    let one = true, two = true;
    for (let i = 1; i < n && (one || two); i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      if (!g.inside(x, z)) return false;
      const floor = g.height(x, z), top = topAt(x, z), y1 = from + (low - from) * t, y2 = from + (high - from) * t;
      if (y1 < floor || y1 > top) one = false;
      if (y2 < floor || y2 > top) two = false;
    }
    return one || two;
  };
  const rooms = def.rooms, total = (rooms.length * (rooms.length - 1)) / 2;
  let done = 0;
  for (let i = 0; i < rooms.length; i++) for (let k = i + 1; k < rooms.length; k++) {
    const a = rooms[i]!, b = rooms[k]!, A = pts.get(a.id)!, B = pts.get(b.id)!;
    // A room that lies wholly over another has no floor of its own on the plan: it is seen from wherever one gets to it, and by nobody through a wall.
    let seen = out.get(a.id)!.has(b.id), left = A.length && B.length ? 420 : 0;
    for (let n = 0; !seen && left > 0; n++, left--) { const p = A[(n * 17) % A.length]!, q = B[(n * 29 + ((n / 13) | 0)) % B.length]!; seen = clear(p, q) || clear(q, p); }
    if (seen) { out.get(a.id)!.add(b.id); out.get(b.id)!.add(a.id); }
    if (++done % 6 === 0) yield done / total;
  }
  return out;
}
