import { AT_HOME, CELL_M, roll, type BiomeId, type Land, type RoadLine } from '@frontier/shared';
import type { DressKind, DressProp } from '../kit/biomes/index.ts';

/**
 * What lies along a path that feet have worn (RoadLine.path; scripts/worldgen/trails.py finds its line), and along a cart road where it goes round a hill: steps of rock or logs where it climbs, a low dry wall or a few
 * blocks on the outer side of a bend with a drop behind it, and down the slope what has been thrown out when it was cut. No colliders, nothing higher than a knee.
 */
type Ground = Pick<Land, 'height' | 'road' | 'water' | 'biome' | 'roads'>;
interface Spot { readonly x: number; readonly z: number; /** Along the path, the way it is written down. */ readonly ux: number; readonly uz: number; readonly half: number; readonly y: number; readonly n: number; /** Of a step: which way is up. Of a bend: which side is the outer one. */ readonly to: number }
interface Trails { steps: Map<number, Spot[]>; bends: Map<number, Spot[]>; sides: Map<number, Spot[]> }
const known = new WeakMap<readonly RoadLine[], Trails>(), keyOf = (cx: number, cz: number): number => (cx + 128) * 256 + cz + 128;
/** Metres between two of its points as it is looked at here. Rise over run from which on there are steps, and how high one is. */
const FINE = 0.5, CLIMB = 0.255, RISE = 0.2;
/** A bend: so much of a turn (radians) within so many metres to either side. */
const BEND = 1.05, ROUND_M = 7;
const add = (m: Map<number, Spot[]>, s: Spot): void => { const key = keyOf(Math.floor(s.x / CELL_M), Math.floor(s.z / CELL_M)), l = m.get(key); if (l) l.push(s); else m.set(key, [s]); };

/** All of it that follows from the lines alone, once for a land; heights beside the path are asked cell by cell. */
function trailsOf(roads: readonly RoadLine[]): Trails {
  let t = known.get(roads); if (t) return t; t = { steps: new Map(), bends: new Map(), sides: new Map() };
  let n = 0;
  for (const r of roads) {
    // Of a cart road only what lies beside it, where it goes round a hill; a paved one is kept in order.
    if (!r.path && (AT_HOME || r.paved)) continue; const round = r.path ? ROUND_M : ROUND_M * 1.7;
    const x: number[] = [], z: number[] = [], y: number[] = [], h: number[] = [];
    for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i]!, b = r.points[i + 1]!, m = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / FINE));
      for (let k = 0; k < m; k++) { const u = k / m; x.push(a.x + (b.x - a.x) * u); z.push(a.z + (b.z - a.z) * u); y.push((a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * u); h.push((a.half ?? r.half) + ((b.half ?? r.half) - (a.half ?? r.half)) * u); }
    }
    const last = x.length - 1, clip = (i: number): number => Math.max(0, Math.min(last, i)), way = (i: number, m: number): readonly [number, number] => { const a = clip(i - m), b = clip(i + m), l = Math.hypot(x[b]! - x[a]!, z[b]! - z[a]!) || 1; return [(x[b]! - x[a]!) / l, (z[b]! - z[a]!) / l]; };
    let risen = 0, along = 9;
    for (let i = 1; i < last; i++, n++) {
      const [ux, uz] = way(i, 3), at = (to: number, off = 0): Spot => ({ x: x[i]! - uz * off, z: z[i]! + ux * off, ux, uz, half: h[i]!, y: y[i]!, n, to });
      const g = (y[clip(i + 4)]! - y[clip(i - 4)]!) / ((clip(i + 4) - clip(i - 4)) * FINE), up = Math.sign(g);
      if (r.path && Math.abs(g) > CLIMB) { risen += Math.abs(g) * FINE; if (risen >= RISE) { risen -= RISE; add(t.steps, at(up)); } } else risen = RISE * 0.5;
      const k = Math.round(round / FINE), [ax, az] = way(i - k, 4), [bx, bz] = way(i + k, 4), turn = Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
      // Pieces of the wall are as long as they are; on the outer side of a bend there is more to walk round than in its middle.
      along += FINE * (1 + Math.min(1.2, Math.abs(turn) / (2 * round) * (h[i]! + 0.5)));
      if (Math.abs(turn) > BEND && along >= 1.42) { along = 0; add(t.bends, at(turn > 0 ? -1 : 1, (turn > 0 ? -1 : 1) * (h[i]! + 0.42))); }
      if (n % 4 === 0) add(t.sides, at(0));
    }
  }
  known.set(roads, t); return t;
}

const WOODED: ReadonlySet<BiomeId> = new Set<BiomeId>(['broadleaf', 'oldgrowth', 'conifer', 'marsh', 'alpine']);
export function trailCell(land: Ground, cx: number, cz: number): DressProp[] {
  const { steps, bends, sides } = trailsOf(land.roads), key = keyOf(cx, cz), out: DressProp[] = [], inside = (x: number, z: number): boolean => Math.floor(x / CELL_M) === cx && Math.floor(z / CELL_M) === cz;
  const put = (kind: DressKind, x: number, z: number, yaw: number, s: number, seed: number): void => { if (inside(x, z) && !land.water(x, z)) out.push({ kind, x, z, yaw, s, seed }); };
  for (const q of steps.get(key) ?? []) {
    const dice = (c: number): number => roll(q.n, 11, 700 + c); if (dice(0) < 0.05) continue;
    // Logs where there is wood, and one kind for the whole flight.
    const logs = WOODED.has(land.biome(q.x, q.z)) && roll(Math.floor(q.n / 160), 5, 709) < 0.6;
    put('trailstep', q.x + (dice(1) - 0.5) * 0.16, q.z + (dice(2) - 0.5) * 0.16, Math.atan2(q.ux * q.to, q.uz * q.to) + (dice(3) - 0.5) * 0.2, Math.max(0.8, Math.min(1.35, q.half + 0.12)), (logs ? 4 : 0) + Math.floor(dice(4) * 4));
  }
  for (const q of bends.get(key) ?? []) {
    const dice = (c: number): number => roll(q.n, 12, 720 + c), ox = -q.uz * q.to, oz = q.ux * q.to; if (q.y - land.height(q.x + ox * 3, q.z + oz * 3) < 0.7) continue;
    // Whole bends have a wall and others have none; where one has come down its stones lie below.
    const walled = roll(Math.round(q.x / 40), Math.round(q.z / 40), 731) < 0.68, whole = dice(0) > 0.14;
    if (walled && whole) put('parapet', q.x, q.z, Math.atan2(ox, oz) + (dice(1) - 0.5) * 0.12, 0.95 + 0.12 * dice(2), Math.floor(dice(3) * 6));
    else if (walled) put('stones', q.x + ox * (0.8 + dice(4) * 1.6), q.z + oz * (0.8 + dice(5) * 1.6), dice(6) * 6.283, 0.8 + 0.4 * dice(7), Math.floor(dice(8) * 1e6));
    else if (dice(9) < 0.34) put('fallen', q.x + ox * (0.25 + 0.4 * dice(10)), q.z + oz * (0.25 + 0.4 * dice(10)), dice(11) * 6.283, 0.42 + 0.3 * dice(12), Math.floor(dice(13) * 2) * 3);
  }
  for (const q of sides.get(key) ?? []) {
    const left = land.height(q.x - q.uz * 5, q.z + q.ux * 5) - q.y, right = land.height(q.x + q.uz * 5, q.z - q.ux * 5) - q.y;
    for (const s of [-1, 1]) {
      const there = s > 0 ? left : right, dice = (c: number): number => roll(q.n, s + 14, 740 + c); if (Math.abs(there) < 1.3) continue;
      const lie = (kind: DressKind, off: number, size: number, c: number): void => { const m = (dice(c) - 0.5) * 2.4, x = q.x - q.uz * s * off + q.ux * m, z = q.z + q.ux * s * off + q.uz * m; if (land.road(x, z) > 0.15) put(kind, x, z, dice(c + 1) * 6.283, size, Math.floor(dice(c + 2) * 1e6) * (kind === 'fallen' ? 3 : 1)); };
      if (there < 0) {
        // Thrown out when it was cut: thick under the edge, fewer and larger further down, and in heaps, not evenly.
        const much = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(q.n * 0.021 + s)) ** 2;
        if (dice(0) < 0.62 * much) lie('stones', q.half + 0.5 + dice(1) * 1.6, 0.35 + 0.4 * dice(2), 3);
        if (dice(6) < 0.4 * much) lie('stones', q.half + 1.8 + dice(7) ** 1.4 * 6, 0.5 + 0.6 * dice(8) ** 2, 9);
        if (dice(12) < 0.06 * much) lie('fallen', q.half + 2.5 + dice(13) * 5, 0.4 + 0.35 * dice(14), 15);
      } else if (dice(20) < 0.22) lie('stones', q.half + 0.15 + dice(21) * 0.5, 0.25 + 0.3 * dice(22), 23);
      else if (dice(26) < 0.2) lie('tussock', q.half + 0.7 + dice(27) * 0.8, 0.6 + 0.4 * dice(28), 29);
    }
  }
  return out;
}
