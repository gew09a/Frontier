import type { DungeonGround } from '@frontier/shared';
import type { Lamp } from '../light.ts';
import { mixLay, type Lay } from '../mesh.ts';
import { dice } from './dice.ts';
import { ashlar, course, dressed, pierced, trimmed, type Opening, type Stone } from './gothic.ts';
import type { Mason } from './mason.ts';

/**
 * Walls of the dead: row over row of places hewn into the rock, somebody in most of them, and a small flame for whoever is still remembered. How many
 * of them burn may change along the wall, so that one sees the very place where nobody was laid to rest any more.
 */
export interface NicheWall { rooms: readonly string[]; /** Rows over each other, and metres from one to the next. */ rows: number; high: number; stone: Stone; /** Share of the flames that burn there, 0..1; and of the places that are taken. */ lit: (x: number, z: number) => number; taken: (x: number, z: number) => number }
const L: Lay = { r: 0, g: 0, b: 0, surf: 'stone' }, WIDE = 2.15;
/** What a flame in a niche gives: enough for its own arch and the faces beside it. */
const FLAME = { c: [1, 0.62, 0.27], k: 0.75, reach: 4.6 } as const;
export interface Niches { readonly lamps: readonly Lamp[]; make(m: Mason): void }
export function nichesOf(g: DungeonGround, walls: readonly NicheWall[]): Niches {
  const lamps: Lamp[] = [], jobs: ((m: Mason) => void)[] = [];
  for (const q of walls) for (const t of g.tiers) for (const w of t.walls) {
    if (!q.rooms.includes(w.room)) continue;
    const long = Math.hypot(w.bx - w.ax, w.bz - w.az), n = Math.floor(long / WIDE); if (n < 1) continue;
    // A shore, with the same cavern going on behind it and further down: there is no rock there to cut them into.
    const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, foot = Math.min(w.ya, w.yb); if ([3, 5, 7, 9].some((d) => g.tiers.some((o) => { const a = o.at(mx - w.nx * d, mz - w.nz * d); return a !== null && a.room.roof === 'rock' && a.y < foot - 3; }))) continue;
    const right = (w.bx - w.ax) * w.nz - (w.bz - w.az) * w.nx > 0, ox = right ? w.ax : w.bx, oz = right ? w.az : w.bz, yaw = Math.atan2(w.nx, w.nz), ux = w.nz, uz = -w.nx, gap = long / n, tall = q.rows * q.high + 1.1, key = Math.round(ox * 5), key2 = Math.round(oz * 5), low = Math.min(w.ya, w.yb);
    const list: { o: Opening; r: number; i: number; taken: boolean; lit: boolean }[] = [];
    for (let i = 0; i < n; i++) for (let r = 0; r < q.rows; r++) {
      if (dice(key + i, key2, r, 3) > 0.96) continue;
      const x = (i + 0.5) * gap + (dice(key, key2, i, r) - 0.5) * 0.16, wx = ox + ux * x, wz = oz + uz * x, y = low + 0.75 + r * q.high, taken = dice(key + i, key2 + r, 1, 4) < q.taken(wx, wz), lit = taken && dice(key + i, key2 + r, 2, 5) < q.lit(wx, wz);
      list.push({ o: { x, half: 0.82, sill: y, spring: y + q.high * 0.36, rise: q.high * 0.3 }, r, i, taken, lit });
      if (lit) lamps.push({ x: wx + w.nx * 0.12, y: y + 0.34, z: wz + w.nz * 0.12, r: FLAME.c[0] * FLAME.k, g: FLAME.c[1] * FLAME.k, b: FLAME.c[2] * FLAME.k, reach: FLAME.reach, flame: 0.32, room: '' });
    }
    jobs.push((m) => m.at(ox, 0, oz, yaw, () => {
      const s = q.stone, top = (x: number): number => low + tall + 0.7 * (dice(Math.round((x + key) / 1.3), key2, 6) - 0.5);
      // Row by row: each is a wall of its own, its openings over those of the row below.
      for (let r = 0; r < q.rows; r++) { const y0 = r ? low + 0.59 + r * q.high : low - 0.6; pierced(m, 0, long, y0, r + 1 === q.rows ? top : low + 0.59 + (r + 1) * q.high, list.filter((e) => e.r === r).map((e) => e.o), 0.95, s, { n: 3 }); if (r) course(m, 0, long, y0 - 0.06, s, 0.14, 0.09); }
      // Its back: a stair or another room may lie behind it.
      for (let k = 0, k1 = Math.max(1, Math.round(long / 4)); k < k1; k++) for (let y = low - 0.6; y < low + tall - 0.4; y += 3.2) { const x0 = (k / k1) * long, x1 = ((k + 1) / k1) * long, y1 = Math.min(y + 3.2, low + tall - 0.35); m.quad([x1, y, -0.95], [x0, y, -0.95], [x0, y1, -0.95], [x1, y1, -0.95], ashlar(s, x0 + key, y, 0.85)); }
      // Its two ends, where one walks round it.
      { const y0 = low - 0.6, y1 = low + tall - 0.35, l = ashlar(s, key, key2, 0.9); m.quad([0, y0, -0.95], [0, y0, 0], [0, y1, 0], [0, y1, -0.95], l); m.quad([long, y0, 0], [long, y0, -0.95], [long, y1, -0.95], [long, y1, 0], l); }
      for (const e of list) {
        const { x, half, sill } = e.o, dark = mixLay(s.dark, '#171a1c', 0.7, 0.5, 'mud', L); m.quad([x - half, sill, -0.94], [x + half, sill, -0.94], [x + half, sill + q.high * 0.7, -0.94], [x - half, sill + q.high * 0.7, -0.94], dark, { plain: true });
        if (e.r === 1 || dice(key, e.i, e.r, 7) > 0.7) dressed(m, e.o, s, { rolls: 1, r: 0.07, n: 3 });
        if (e.taken) { const c = mixLay('#8b8370', '#5c5a4e', dice(key, e.i, e.r, 8), 0.85, 'cloth', L), h = 0.2 + 0.1 * dice(key, e.i, e.r, 9); m.box(x - half * 0.86, sill, -0.8, x + half * 0.5, sill + h, -0.3, c, 'b'); m.box(x + half * 0.5, sill, -0.72, x + half * 0.82, sill + h * 1.25, -0.38, c, 'b'); }
        if (!e.lit) continue;
        const a = x + (dice(key, e.i, e.r, 10) - 0.5) * 0.9, h = 0.08 + 0.12 * dice(key, e.i, e.r, 11); m.box(a - 0.035, sill, -0.12, a + 0.035, sill + h, -0.05, mixLay('#c2b494', '#a99a78', 0.5, 0.9, 'none', L), 'b');
        const f = mixLay('#ffc163', '#ffc163', 0, 1, 'none', L), y = sill + h, z = -0.085; m.facet([a - 0.04, y, z], [a + 0.04, y, z], [a, y + 0.19, z], f, [1, 1, 1], 1); m.facet([a, y, z + 0.04], [a, y, z - 0.04], [a, y + 0.19, z], f, [1, 1, 1], 1); m.facet([a, y, z - 0.04], [a, y, z + 0.04], [a, y + 0.19, z], f, [1, 1, 1], 1);
      }
    }));
  }
  return { lamps, make: (m) => { for (const j of jobs) j(m); } };
}
