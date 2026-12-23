import { type DungeonDef, type DungeonGround } from '@frontier/shared';
import { boxOf } from './flat.ts';

/**
 * Which rooms can be seen from which. Rays across the floor plan, once: a room that no ray reaches is not
 * drawn while one stands there. Storeys need no thought: rooms never lie above each other.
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
  const clear = (a: readonly [number, number], b: readonly [number, number]): boolean => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6); for (let i = 1; i < n; i++) if (!g.inside(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; };
  const rooms = def.rooms, total = (rooms.length * (rooms.length - 1)) / 2;
  let done = 0;
  for (let i = 0; i < rooms.length; i++) for (let k = i + 1; k < rooms.length; k++) {
    const a = rooms[i]!, b = rooms[k]!, A = pts.get(a.id)!, B = pts.get(b.id)!;
    let seen = out.get(a.id)!.has(b.id), left = 420;
    for (let n = 0; !seen && left > 0; n++, left--) seen = clear(A[(n * 17) % A.length]!, B[(n * 29 + ((n / 13) | 0)) % B.length]!);
    if (seen) { out.get(a.id)!.add(b.id); out.get(b.id)!.add(a.id); }
    if (++done % 6 === 0) yield done / total;
  }
  return out;
}
