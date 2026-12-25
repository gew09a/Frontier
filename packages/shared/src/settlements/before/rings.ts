import { corner, type Ground, type Pt } from './ground.ts';
import type { Lot } from './lots.ts';
import { evenly, lengthOf, type Net, type Street } from './streets.ts';

/**
 * The line of a wall. It goes round what stands at that moment, no further than it has to, and gives way to
 * the ground: rather along a crest than across a slope, and not into the water, where it simply ends.
 */
export interface Gate extends Pt { /** Which way is out. */ yaw: number; main: boolean }
export interface Ring {
  from: number;
  /** Closed, points about five metres apart. */
  line: Pt[];
  gates: Gate[];
  /** Stretches of wall between gates and water, end to end. */
  runs: Pt[][];
  towers: (Pt & { yaw: number })[];
}
const RAYS = 90, WAYS = 6, SHIFT = 3;
/** Clear ground between the last back yard and the wall. */
const ROOM = 6;
/** Half of what is left open for a gate. */
const OPENING = 4.9;

export function ringAround(net: Net, lots: readonly Lot[], from: number, inner: Ring | null): Ring | null {
  const { g } = net, pts: Pt[] = [];
  for (const l of lots) if (l.from <= from) for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) pts.push(corner(l, u, v));
  // The lanes they live on belong inside as well, as far as somebody lives there.
  for (const st of net.streets) { const upTo = Math.max(0, ...lots.filter((l) => l.street === st && l.from <= from).map((l) => l.at)); if (upTo > 0) for (const p of evenly(st.points, 5).slice(0, Math.ceil(upTo / 5) + 1)) pts.push(p); }
  if (inner) for (const p of inner.line) pts.push(p);
  if (pts.length < 12) return null;
  const c = { x: 0, z: 0 };
  for (const p of pts) { c.x += p.x / pts.length; c.z += p.z / pts.length; }
  // How far out it has to be in every direction.
  const need = new Array<number>(RAYS).fill(18);
  for (const p of pts) {
    const r = Math.hypot(p.x - c.x, p.z - c.z), a = Math.atan2(p.x - c.x, p.z - c.z), wide = Math.ceil((7 / Math.max(10, r) / (Math.PI * 2)) * RAYS), k = Math.round((a / (Math.PI * 2)) * RAYS);
    for (let i = -wide; i <= wide; i++) { const q = (k + i + RAYS * 2) % RAYS; need[q] = Math.max(need[q]!, r + ROOM); }
  }
  // A wall does not fold in and out with every yard: it bridges the gaps.
  let r = need.map((_, k) => { let m = need[k]!; for (let i = 1; i <= 7; i++) m = Math.max(m, Math.min(need[(k + i) % RAYS]!, need[(k + RAYS - i) % RAYS]!) * Math.cos((i / RAYS) * 6.283) - i * 0.5); return m; });
  for (let t = 0; t < 3; t++) r = r.map((v, k) => Math.max(need[k]!, (r[(k + RAYS - 1) % RAYS]! + 2 * v + r[(k + 1) % RAYS]!) / 4));
  r = settle(g, c, r);
  const raw = r.map((d, k) => { const a = (k / RAYS) * Math.PI * 2; return { x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d }; });
  const line = evenly([...raw, raw[0]!], 5).slice(0, -1);
  return finish(net, { from, line, gates: [], runs: [], towers: [] }, lots);
}

/** For every direction one of a few places further out, so that the whole of it is the least trouble: a walk round the circle. */
function settle(g: Ground, c: Pt, r: readonly number[]): number[] {
  const price = (k: number, w: number): number => {
    const a = (k / RAYS) * Math.PI * 2, d = r[k]! + w * SHIFT, x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, i = g.index(x, z);
    // Ground that falls away outside is what one wants to stand on.
    const out = g.high[g.index(c.x + Math.sin(a) * (d + 7), c.z + Math.cos(a) * (d + 7))]!;
    return w * 1.1 + g.grade[i]! * 14 + (g.wet[i] ? 30 : 0) + (g.taken[i] ? 40 : 0) - Math.max(0, Math.min(3, g.high[i]! - out)) * 1.4;
  };
  // Twice round, so that the end fits the beginning.
  const n = RAYS * 2, cost: number[][] = [], from: number[][] = [];
  for (let k = 0; k < n; k++) {
    cost.push([]); from.push([]);
    for (let w = 0; w < WAYS; w++) {
      const own = price(k % RAYS, w);
      if (k === 0) { cost[0]!.push(own); from[0]!.push(0); continue; }
      let best = Infinity, at = 0;
      for (let v = 0; v < WAYS; v++) { const to = cost[k - 1]![v]! + Math.abs(v - w) * 4.5; if (to < best) { best = to; at = v; } }
      cost[k]!.push(best + own); from[k]!.push(at);
    }
  }
  let w = cost[n - 1]!.indexOf(Math.min(...cost[n - 1]!));
  const pick = new Array<number>(RAYS).fill(0);
  for (let k = n - 1; k >= 0; k--) { if (k >= RAYS / 2 && k < RAYS / 2 + RAYS) pick[k % RAYS] = w; w = from[k]![w]!; }
  return r.map((d, k) => d + ((pick[(k + RAYS - 1) % RAYS]! + 2 * pick[k]! + pick[(k + 1) % RAYS]!) / 4) * SHIFT);
}

/** Gates where streets go through, wall between them, towers where it turns and now and then. */
function finish(net: Net, ring: Ring, lots: readonly Lot[]): Ring {
  const { g } = net, { line } = ring, n = line.length;
  for (const s of net.streets) {
    for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1]!, b = s.points[i]!;
      let hit: { x: number; z: number; k: number } | null = null;
      for (let k = 0; k < n && !hit; k++) {
        const p = line[k]!, q = line[(k + 1) % n]!, d = (b.x - a.x) * (q.z - p.z) - (b.z - a.z) * (q.x - p.x);
        if (Math.abs(d) < 1e-9) continue;
        const t = ((p.x - a.x) * (q.z - p.z) - (p.z - a.z) * (q.x - p.x)) / d, u = ((p.x - a.x) * (b.z - a.z) - (p.z - a.z) * (b.x - a.x)) / d;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) hit = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, k };
      }
      if (!hit) continue;
      // A lane that only sticks its nose out stops at the wall instead.
      if ((s.kind === 'lane' || s.kind === 'street') && !leadsOn(net, lots, s, i)) { s.points = [...s.points.slice(0, i), { x: a.x + (hit.x - a.x) * 0.4, z: a.z + (hit.z - a.z) * 0.4 }]; break; }
      const p = line[(hit.k + n - 1) % n]!, q = line[(hit.k + 2) % n]!, len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      let nx = (q.z - p.z) / len, nz = -(q.x - p.x) / len;
      if (nx * (b.x - a.x) + nz * (b.z - a.z) < 0) { nx = -nx; nz = -nz; }
      if (ring.gates.every((o) => Math.hypot(o.x - hit.x, o.z - hit.z) > OPENING * 2.4)) ring.gates.push({ x: hit.x, z: hit.z, yaw: Math.atan2(nx, nz), main: s.kind !== 'lane' });
    }
  }
  // What is left between the gates, dry ground only.
  const fine = evenly([...line, line[0]!], 1.2).slice(0, -1), ok = fine.map((p) => { const i = g.index(p.x, p.z); return !g.wet[i] && !g.taken[i] && ring.gates.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > OPENING); });
  const start = ok.indexOf(false);
  let run: Pt[] = [];
  const close = (): void => { if (run.length > 3) ring.runs.push(evenly(run, 5)); run = []; };
  for (let j = 0; j < fine.length; j++) { const k = (j + Math.max(0, start)) % fine.length; if (ok[k]) run.push(fine[k]!); else close(); }
  // A gate post is where the wall ends, not a step before it.
  if (start < 0 && run.length) run.push(run[0]!);
  close();
  for (const w of ring.runs) {
    let since = 0;
    for (let i = 0; i < w.length; i++) {
      const p = w[i]!, a = w[Math.max(0, i - 1)]!, b = w[Math.min(w.length - 1, i + 1)]!, turn = Math.abs(Math.sin(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z)));
      since += i ? 5 : 100;
      const end = i === 0 || i === w.length - 1;
      if (!(end ? !ring.gates.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9) : since > 38 || (since > 17 && turn > 0.3)) || ring.gates.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 11)) continue;
      ring.towers.push({ ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2 });
      since = 0;
    }
  }
  // Nobody builds against it, and no later street breaks through.
  for (const p of fine) for (const [dx, dz] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]] as const) { const i = g.index(p.x + dx, p.z + dz); if (net.block[i] === 0 && net.near[i]! > 3.2) net.block[i] = 2; }
  return ring;
}
/** Does anybody live, or any other street begin, on what lies beyond this point of a street? */
function leadsOn(net: Net, lots: readonly Lot[], s: Street, i: number): boolean {
  const at = lengthOf(s.points.slice(0, i));
  if (lots.some((l) => l.street === s && l.at > at)) return true;
  const rest = s.points.slice(i);
  return net.streets.some((t) => t !== s && rest.some((p) => Math.hypot(p.x - t.points[0]!.x, p.z - t.points[0]!.z) < 4));
}
