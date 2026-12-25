import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contHeight, waterAt } from '../../continent/index.ts';
import { Wet, corner, isDry, overlaps, type Ground, type Pt, type Rect } from './ground.ts';
import type { Net } from './streets.ts';

/** Where the place touches water that carries a boat: a line along the shore, and jetties out from it. */
export interface Jetty extends Pt { /** Which way it runs out. */ yaw: number; long: number; from: number }
export interface Shore {
  /** The edge of the water, about four metres apart. */
  line: Pt[];
  /** From the land towards the water. */
  ox: number; oz: number;
  level: number;
  jetties: Jetty[];
}

/** The nearest good piece of shore, with a street down to it. */
export function findShore(net: Net, centre: Pt): Shore | null {
  const shore = shoreNear(net.g, centre); if (!shore) return null; const { ox, oz } = shore, edge = shore.edge, way = net.wayTo({ x: edge.x - ox * 4, z: edge.z - oz * 4 });
  if (!way) return null;
  if (way.points.length > 1) net.add({ kind: 'street', half: 2.3, points: way.points, start: way.start, from: 4, bridges: [] });
  return shore;
}
/** The same without the street: whoever asks sees to it that one gets there. */
export function shoreNear(g: Ground, centre: Pt): (Shore & { edge: Pt }) | null {
  const { n } = g;
  let best = -1, bestScore = Infinity;
  for (let r = 4; r < n - 4; r++) for (let c = 4; c < n - 4; c++) {
    const i = r * n + c;
    if (g.wet[i] || g.taken[i] || g.grade[i]! > 0.45) continue;
    const away = hypot(g.x(i) - centre.x, g.z(i) - centre.z);
    if (away > 170 || away < 22 || away >= bestScore) continue;
    if (g.wet[i + 1] !== Wet.Dry || g.wet[i - 1] !== Wet.Dry || g.wet[i + n] !== Wet.Dry || g.wet[i - n] !== Wet.Dry) {
      // Deep enough for a keel within a jetty's length.
      let deep = 0;
      for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) if (g.wet[(r + dr) * n + c + dc] === Wet.Deep) deep++;
      const w = waterAt(g.x(i) , g.z(i)) ?? nearWater(g, i);
      if (deep < 9 || !w || w.kind === 'lava') continue;
      const score = away + g.grade[i]! * 60;
      if (score < bestScore) { best = i; bestScore = score; }
    }
  }
  if (best < 0) return null;
  // Towards the water: away from the dry cells round about.
  let ox = 0, oz = 0;
  for (let dr = -6; dr <= 6; dr++) for (let dc = -6; dc <= 6; dc++) { const k = best + dr * n + dc; if (g.wet[k]) { const d = hypot(dr, dc) || 1; ox += dc / d; oz += dr / d; } }
  const len = hypot(ox, oz);
  if (len < 1) return null;
  ox /= len; oz /= len;
  const base = { x: g.x(best), z: g.z(best) }, edge = waterline(base, ox, oz);
  if (!edge) return null;
  const line: Pt[] = [], tx = -oz, tz = ox;
  for (let k = -8; k <= 8; k++) { const p = waterline({ x: edge.x + tx * k * 4 - ox * 8, z: edge.z + tz * k * 4 - oz * 8 }, ox, oz); if (p) line.push(p); else if (k > 0) break; else line.length = 0; }
  if (line.length < 7) return null;
  // What sticks out or falls back too far is another shore.
  const level = (waterAt(edge.x + ox * 2, edge.z + oz * 2) ?? nearWater(g, best))?.level ?? 0;
  const shore: Shore & { edge: Pt } = { line, ox, oz, level, jetties: [], edge };
  for (const [at, from, long] of [[0.5, 4, 17], [0.16, 5, 22], [0.84, 6, 26]] as const) {
    const p = line[Math.round((line.length - 1) * at)]!;
    let reach = 0;
    for (let d = 4; d <= long; d += 2) { const w = waterAt(p.x + ox * d, p.z + oz * d); if (!w) break; reach = d; }
    if (reach > 7) shore.jetties.push({ x: p.x, z: p.z, yaw: atan2(ox, oz), long: reach, from });
  }
  return shore;
}
function nearWater(g: Ground, i: number): ReturnType<typeof waterAt> {
  for (const d of [1, -1, g.n, -g.n]) { const w = waterAt(g.x(i + d), g.z(i + d)); if (w) return w; }
  return null;
}
/** Walks towards the water until its feet are wet. */
function waterline(from: Pt, ox: number, oz: number): Pt | null {
  if (waterAt(from.x, from.z)) return null;
  let lo = 0, hi = -1;
  for (let d = 1; d <= 22; d += 1) if (waterAt(from.x + ox * d, from.z + oz * d)) { hi = d; break; }
  if (hi < 0) return null;
  lo = hi - 1;
  for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (waterAt(from.x + ox * m, from.z + oz * m)) hi = m; else lo = m; }
  return { x: from.x + ox * lo, z: from.z + oz * lo };
}

/** Ploughland and paddocks outside the houses. They give way when the houses come. */
export interface Patch extends Rect { from: number; until: number; seed: number; dist: number }
export function patches(g: Ground, centre: Pt, seedAt: (i: number) => number, busy: (r: Rect) => number): Patch[] {
  const out: Patch[] = [];
  let k = 0;
  for (let ring = 1; ring < 13; ring++) for (let i = 0; i < ring * 6; i++, k++) {
    const s = seedAt(k), a = (i / (ring * 6)) * Math.PI * 2 + s * 0.8, d = ring * 19 + ((s * 7.3) % 1) * 9, x = centre.x + sin(a) * d, z = centre.z + cos(a) * d, j = g.index(x, z);
    if (d > 226 || g.grade[j]! > 0.24) continue;
    // Furrows run along the slope, not down it.
    const gx = contHeight(x + 3, z) - contHeight(x - 3, z), gz = contHeight(x, z + 3) - contHeight(x, z - 3), yaw = hypot(gx, gz) > 0.3 ? atan2(gx, gz) : s * 6.28;
    const r = { x, z, hx: 7.6, hz: 5 + ((s * 3.7) % 1) * 3, yaw };
    let free = true;
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const p = corner(r, u, v), q = g.index(p.x, p.z); if (g.wet[q] || g.taken[q] || g.road[q]! < 2.5 || Math.abs(p.x - g.cx) > 240 || Math.abs(p.z - g.cz) > 240) free = false; }
    if (!free || !isDry(r)) continue;
    if (out.some((o) => overlaps(o, r, 1.2))) continue;
    const until = busy(r);
    if (until > 3) out.push({ ...r, from: 0, until, seed: Math.floor(s * 1e9), dist: d });
  }
  return out;
}
