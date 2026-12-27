import type { DungeonGround, RoomDef } from '@frontier/shared';
import { mixLay, type Lay } from '../mesh.ts';
import { dice } from './dice.ts';
import type { V3 } from './field.ts';
import { ashlar, course, dressed, PANES, pierced, trimmed, window, type Opening, type Stone } from './gothic.ts';
import type { Mason } from './mason.ts';
import { on, type Sheet } from './sheet.ts';

/**
 * Houses out of the plan alone: every wall of the data with an inside and an outside, windows where there is air behind it, a passage where one goes
 * through, and over it all a roof whose height is its distance to the walls. So a room of any outline has one, and none is a box with a lid.
 */
type Tier = DungeonGround['tiers'][number];
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' };
export interface RoomsPlan { stone: Stone; /** Is there open air at a place behind a wall. */ outside: (x: number, z: number) => boolean; roomOf: (id: string) => RoomDef; /** Left to somebody else. */ bare: ReadonlySet<string>; seed: number }
export function houseWalls(m: Mason, t: Tier, p: RoomsPlan): void {
  const s = p.stone;
  for (const w of t.walls) {
    if (w.kind !== 'wall' || p.bare.has(w.room)) continue;
    const long = Math.hypot(w.bx - w.ax, w.bz - w.az), room = p.roomOf(w.room), indoors = room.roof !== 'water' && room.roof !== 'open'; if (long < 0.05) continue;
    const right = ((w.bx - w.ax) * w.nz - (w.bz - w.az) * w.nx) > 0, ox = right ? w.ax : w.bx, oz = right ? w.az : w.bz, ya = right ? w.ya : w.yb, yb = right ? w.yb : w.ya, floor = Math.max(ya, yb), /** Under the open sky a wall is as high as a wall is, not as the sky. */ top = indoors ? room.top : Math.min(room.top, floor + 4.4 + 1.6 * dice(Math.round(w.ax), Math.round(w.az), p.seed, 9)), high = top - floor, cx = (w.ax + w.bx) / 2, cz = (w.az + w.bz) / 2, open = p.outside(cx - w.nx * 2.6, cz - w.nz * 2.6), key = Math.round(cx * 7), key2 = Math.round(cz * 7);
    if (high < 0.6) continue;
    m.at(ox, 0, oz, Math.atan2(w.nx, w.nz), () => {
      const n = indoors && open && long > 2.6 && high > 3.4 ? Math.max(1, Math.round(long / 4.4)) : 0, gap = long / Math.max(1, n), tall = high > 14, list: Opening[] = [];
      for (let i = 0; i < n; i++) { if (dice(key, key2, i, p.seed) > 0.86) continue; const half = Math.min(gap * 0.24, tall ? 1.15 : 0.8); list.push({ x: (i + 0.5) * gap, half, sill: floor + high * (tall ? 0.18 : 0.34), spring: floor + high * 0.66, rise: half * 1.5 }); }
      const y0 = Math.min(ya, yb) - 0.4, thick = 0.9;
      pierced(m, 0, long, y0, top, list, thick, s, { n: 5, splay: 0.15 });
      for (const [i, q] of list.entries()) { dressed(m, q, s, { rolls: 1, hood: tall, r: 0.11, n: 5, foot: true }); window(m, q, -0.6, s, dice(key, i, key2, 4) > 0.3 ? PANES.warm! : PANES.dead!, key + i, { lights: tall ? 2 : 1 }); }
      if (long > 1.4 && high > 3) { course(m, 0, long, floor + Math.min(1.1, high * 0.2), s, 0.24, 0.12); if (high > 6) course(m, 0, long, floor + high * 0.78, s, 0.34, 0.2); }
      if (!open) { m.quad([0, top, 0], [long, top, 0], [long, top, -thick], [0, top, -thick], trimmed(s, 0.5)); return; }
      // From outside: down to whatever it stands on, a foot, a course under the eaves, a buttress now and then.
      m.at(long, 0, -thick, Math.PI, () => {
        pierced(m, 0, long, y0 - 5, top, list.map((q) => ({ ...q, x: long - q.x })), 0.3, s, { n: 5 }); for (const q of list) dressed(m, { ...q, x: long - q.x }, s, { rolls: 1, hood: true, r: 0.13, n: 5, foot: true });
        course(m, 0, long, floor - 0.2, s, 0.5, 0.3); course(m, 0, long, top - 0.5, s, 0.5, 0.36);
        for (let i = 0; i <= n && long > 4; i++) { const x = Math.max(0.5, Math.min(long - 0.5, i * gap)), up = floor + high * 0.74; m.box(x - 0.48, y0 - 5, 0, x + 0.48, up, 1.15, ashlar(s, x + key, 3), 'bkt'); m.quad([x - 0.55, up - 0.1, 1.25], [x + 0.55, up - 0.1, 1.25], [x + 0.55, up + 1.3, 0], [x - 0.55, up + 1.3, 0], trimmed(s, 0.4)); }
      });
      m.quad([0, top, 0], [long, top, 0], [long, top, -thick], [0, top, -thick], trimmed(s, 0.5));
    });
  }
  // Over a way through into something lower the wall goes on.
  for (const l of t.lintels) {
    if (p.bare.has(l.room)) continue; const long = Math.hypot(l.bx - l.ax, l.bz - l.az), right = ((l.bx - l.ax) * l.nz - (l.bz - l.az) * l.nx) > 0, over = p.roomOf(l.room).roof, top = over === 'water' || over === 'open' ? Math.min(l.top, l.from + 1.6) : l.top; if (long < 0.1 || top - l.from < 0.3) continue;
    m.at(right ? l.ax : l.bx, 0, right ? l.az : l.bz, Math.atan2(l.nx, l.nz), () => { m.quad([0, l.from, 0], [long, l.from, 0], [long, top, 0], [0, top, 0], ashlar(s, l.ax, l.from), { plain: true }); m.quad([long, l.from, -0.9], [0, l.from, -0.9], [0, top, -0.9], [long, top, -0.9], ashlar(s, l.ax, l.top), { plain: true }); m.quad([0, l.from, -0.9], [long, l.from, -0.9], [long, l.from, 0], [0, l.from, 0], trimmed(s, 0.6)); dressed(m, { x: long / 2, half: long / 2 - 0.05, sill: l.from - 1, spring: l.from - 0.1, rise: 0.4 }, s, { rolls: 1, r: 0.14, n: 4 }); });
  }
}
/** Roofs. `deep`: metres to the walls, over the rooms this is about. */
export function houseRoofs(m: Mason, deep: Sheet, roomAt: (x: number, z: number) => RoomDef, seed: number, bare: ReadonlySet<string>, seen: (x: number, z: number) => boolean): void {
  const e = 1, eave = 1.3, steep = 1.15, y = (r: RoomDef, d: number): number => r.top + (d + eave) * steep * (d < 4 ? 1 : 1 - (d - 4) * 0.035) - eave * steep + 0.1;
  for (let j = 0; j < deep.rows - 1; j++) for (let i = 0; i < deep.cols - 1; i++) {
    const x = deep.x0 + i * e, z = deep.z0 + j * e, d = on(deep, x + 0.5, z + 0.5); if (d < -eave - 0.4 || !seen(x, z)) continue;
    const r = roomAt(x + 0.5, z + 0.5); if (bare.has(r.id) || (r.roof !== 'timber' && r.roof !== 'vault' && r.roof !== 'barrel') || dice(i >> 1, j >> 1, seed, 3) > 0.985) continue;
    const at = (dx: number, dz: number, down = 0): V3 => { const q = Math.max(-eave, on(deep, x + dx, z + dz)); return [x + dx, y(r, q) - down, z + dz]; }, A = at(0, 0), B = at(1, 0), C = at(1, 1), D = at(0, 1), l = mixLay('#4c5458', '#343b40', dice(i, j, seed), 0.8 + 0.3 * dice(i, j, seed, 2), 'slate', L);
    // Cut so that hips and ridges run along the cut.
    if (Math.abs(A[1] - C[1]) < Math.abs(B[1] - D[1])) { m.facet(A, D, C, l); m.facet(A, C, B, l); } else { m.facet(A, D, B, l); m.facet(D, C, B, l); }
    m.quad(at(0, 0, 0.35), at(1, 0, 0.35), at(1, 1, 0.35), at(0, 1, 0.35), mixLay('#4b3a2b', '#2e241b', dice(i, 5, seed), 0.75, 'timber', L), { pane: 9, plain: true });
  }
}
