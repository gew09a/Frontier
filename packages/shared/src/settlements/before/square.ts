import { contHeight, contRoadDistance, contRoads } from '../../continent/index.ts';
import type { Rng } from '../../rng.ts';
import { HALF, wetAt, type Ground, type Pt } from './ground.ts';
import { evenly, softened, type Net } from './streets.ts';

/** The middle of the place: where the first fire burned, and what stays open round it for good. */
export interface Square { x: number; z: number; /** Closed outline. */ rim: Pt[] }

const RAYS = 20;
const LEAST = 10.5, MOST = 20;

/** The flattest spot near the wanted one, beside a road rather than on it. */
export function pickCentre(x: number, z: number, wander: number): Pt {
  let best = { x, z }, bestScore = Infinity;
  for (let dx = -wander; dx <= wander; dx += 4) for (let dz = -wander; dz <= wander; dz += 4) {
    const px = x + dx, pz = z + dz, h = contHeight(px, pz);
    let lo = h, hi = h, wet = false;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, r = k % 2 ? 13 : 7, qx = px + Math.sin(a) * r, qz = pz + Math.cos(a) * r, q = contHeight(qx, qz); lo = Math.min(lo, q); hi = Math.max(hi, q); wet ||= wetAt(qx, qz); }
    const road = contRoadDistance(px, pz), score = hi - lo + Math.hypot(dx, dz) * 0.05 + (road < 7 ? (7 - road) * 0.9 : 0) + (wet ? 50 : 0);
    if (score < bestScore - 1e-6) { bestScore = score; best = { x: px, z: pz }; }
  }
  return best;
}

/** As far as it stays level, further one way than the other: a green, not a disc. */
export function squareAt(c: Pt, turn: number, rng: Rng): Square {
  const h = contHeight(c.x, c.z), wobble = rng() * 6.28, raw: number[] = [];
  for (let k = 0; k < RAYS; k++) {
    const a = (k / RAYS) * Math.PI * 2, s = Math.sin(a), co = Math.cos(a), along = Math.abs(Math.cos(a - turn));
    const want = LEAST + 1 + (MOST - LEAST - 3) * along ** 1.6 + 1.8 * Math.sin(a * 2 + wobble) + 1.1 * Math.sin(a * 3 + wobble * 2);
    let r = LEAST - 1.5;
    while (r < want && Math.abs(contHeight(c.x + s * (r + 1), c.z + co * (r + 1)) - h) < 1.5 && !wetAt(c.x + s * (r + 4), c.z + co * (r + 4))) r += 1;
    raw.push(Math.min(r, want));
  }
  const rim = raw.map((_, k) => { const a = (k / RAYS) * Math.PI * 2, r = (raw[(k + RAYS - 1) % RAYS]! + 2 * raw[k]! + raw[(k + 1) % RAYS]!) / 4; return { x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r }; });
  return { ...c, rim };
}
/** Inside a closed outline? */
export function within(rim: readonly Pt[], x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) { const a = rim[i]!, b = rim[j]!; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) hit = !hit; }
  return hit;
}

/** The lane around the green, and the ways that lead away from it: the land's own roads first, then the easiest ground. */
export function openWays(net: Net, sq: Square): void {
  const { g } = net, r = Math.hypot(sq.rim[0]!.x - sq.x, sq.rim[0]!.z - sq.z);
  net.add({ kind: 'main', half: 2.2, points: [...sq.rim, sq.rim[0]!], start: r * 0.6, from: 3, bridges: [] });
  const angles: number[] = [];
  const reach = HALF - 14, roads = clippedRoads(g, reach);
  const near = roads.map((pts) => { let d = Infinity, at = 0; pts.forEach((p, i) => { const q = Math.hypot(p.x - sq.x, p.z - sq.z); if (q < d) { d = q; at = i; } }); return { pts, d, at }; }).sort((a, b) => a.d - b.d);
  for (const [i, { pts, d, at, half, paved }] of near.map((o) => ({ ...o, half: (o.pts as RoadPart).half, paved: (o.pts as RoadPart).paved })).entries()) {
    // One further off is somebody else's road.
    if (d > 120) continue;
    const p = pts[at]!;
    if (i === 0 && !within(sq.rim, p.x, p.z)) {
      const way = net.wayTo(p);
      if (way && way.points.length > 1) net.add({ kind: 'main', half: 2.8, points: way.points, start: way.start, from: 3, bridges: [] });
    }
    for (const part of [pts.slice(at), pts.slice(0, at + 1).reverse()]) {
      if (part.length < 3) continue;
      net.add({ kind: 'road', half: Math.max(half, paved ? 2.8 : 2.4), points: part, start: d, from: 3, bridges: [] });
      const e = part[Math.min(part.length - 1, 9)]!;
      angles.push(Math.atan2(e.x - sq.x, e.z - sq.z));
    }
  }
  // Without enough roads, people tread their own.
  const { costTo, pathFrom } = net.flood(sq, 212);
  for (let want = 3 - angles.length; want > 0; want--) {
    let best = -1, bestScore = Infinity;
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      if (angles.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1.15)) continue;
      const i = g.index(sq.x + Math.sin(a) * 178, sq.z + Math.cos(a) * 178), c = costTo(i);
      if (c < bestScore) { best = i; bestScore = c; }
    }
    if (best < 0) break;
    const raw = pathFrom(best);
    angles.push(Math.atan2(raw[raw.length - 1]!.x - sq.x, raw[raw.length - 1]!.z - sq.z));
    raw[0] = { x: sq.x, z: sq.z };
    // It leaves from the lane, not from the middle of the green.
    const pts = evenly(softened(raw), 4), first = pts.findIndex((p) => !within(sq.rim, p.x, p.z));
    const own = first > 0 ? [net.onNet(pts[first]!), ...pts.slice(first + 1)] : pts;
    if (own.length > 2) net.add({ kind: 'main', half: 2.6, points: own, start: r, from: angles.length <= 2 ? 3 : 4, bridges: [] });
  }
}

type RoadPart = Pt[] & { half: number; paved: boolean };
/** What runs through the window of the land's roads, in points a few metres apart. */
function clippedRoads(g: Ground, reach: number): RoadPart[] {
  const out: RoadPart[] = [];
  for (const road of contRoads()) {
    let run: Pt[] = [];
    const end = (): void => { if (run.length > 4) out.push(Object.assign(run, { half: road.half, paved: road.paved }) as RoadPart); run = []; };
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1]!, b = road.points[i]!;
      // Both ends far off on the same side: nothing of it is here.
      if (Math.min(a.x, b.x) > g.cx + reach || Math.max(a.x, b.x) < g.cx - reach || Math.min(a.z, b.z) > g.cz + reach || Math.max(a.z, b.z) < g.cz - reach) { end(); continue; }
      const len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / 4));
      for (let k = 0; k < n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; if (Math.abs(x - g.cx) < reach && Math.abs(z - g.cz) < reach) run.push({ x, z }); else end(); }
    }
    end();
  }
  return out;
}

