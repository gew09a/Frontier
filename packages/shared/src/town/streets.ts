import type { Rng } from '../rng.ts';
import { Grid, Line, evenly, far, mix, offPiece, rounded, toRim, turnOf, type Pt, type Quad } from './shape.ts';
import type { Market, Street, StreetKind, TownInput, TownLand, TownStage } from './types.ts';

/**
 * Streets first. The roads that come in run on through the town and meet beside the market place. Behind each of them, two
 * gardens off, another one runs along with it and bends where it bends, and side streets lead from one to the other like the
 * rungs of a ladder. So every street comes out somewhere, and between them lie blocks a house can stand round.
 */

/** How far out there are streets, by stage. */
export const REACH: readonly number[] = [0, 10, 18, 40, 52, 73, 110, 150];
/** Half the carriageway, and the pavement. */
const WIDTH: Readonly<Record<StreetKind, readonly [half: number, pave: number]>> = { main: [3.1, 2], side: [2.3, 1.25], lane: [1.45, 0] };
/** From a street to the one behind it, two gardens back to back between them; and closer than this two never run beside each other. */
const BEHIND = 46, LEAST = 24;
/** Width and depth of the market place, by the stage it is laid out for. */
const MARKET: readonly (readonly [number, number])[] = [[0, 0], [14, 12], [16, 13], [20, 15], [22, 16], [31, 23], [38, 27], [46, 32]];
const STEP = 2;

interface Piece { a: Pt; b: Pt; street: Street }
/** All the streets there are so far, and how far it is to them. */
export class Net {
  readonly streets: Street[] = [];
  private readonly grid = new Grid<Piece>(10);
  readonly land: TownLand; readonly x: number; readonly z: number;
  constructor(land: TownLand, x: number, z: number) { this.land = land; this.x = x; this.z = z; }
  add(kind: StreetKind, points: readonly Pt[], from: TownStage, out: [boolean, boolean] = [false, false], half = WIDTH[kind][0]): Street {
    const s: Street = { id: this.streets.length, kind, line: new Line(points), half, pave: WIDTH[kind][1], from, out };
    this.streets.push(s); const p = s.line.points, r = half + s.pave + 9;
    for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!; this.grid.add({ a, b, street: s }, Math.min(a.x, b.x) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.z, b.z) + r); }
    return s;
  }
  /** Metres to where the nearest street ends, pavement and all: negative on it. More than nine is far enough. */
  edge(p: Pt, but?: Street): number { let d = 9; const l = this.grid.at(p.x, p.z); for (let i = 0; i < l.length; i++) { const q = l[i]!; if (q.street === but) continue; const e = offPiece(p.x, p.z, q.a, q.b) - q.street.half - q.street.pave; if (e < d) d = e; } return d; }
  /** The nearest carriageway: metres to its kerb, negative on it. */
  kerb(p: Pt): { d: number; street: Street | null } { let d = 9, street: Street | null = null; for (const q of this.grid.at(p.x, p.z)) { const e = offPiece(p.x, p.z, q.a, q.b) - q.street.half; if (e < d) { d = e; street = q.street; } } return { d, street }; }
}

export interface Ways { net: Net; market: Market | null; /** The two or three that everybody comes in on. */ mains: readonly Street[] }

/** The land's roads where they pass, each from the middle outwards; what is missing people have trodden themselves. */
function arms(o: TownInput, land: TownLand, reach: number, rng: Rng): { points: Pt[]; half: number }[] {
  const mid = { x: o.x, z: o.z }, out: { points: Pt[]; half: number }[] = [], half = (h: number): number => Math.max(2.7, Math.min(3.4, h));
  let near: { p: Pt; d: number } | null = null;
  for (const road of land.roads) {
    if (road.points.length < 2 || !road.points.some((p) => far(p, mid) < reach + 80)) continue;
    const line = new Line(evenly(rounded(road.points, 1), 3)), at = line.near(mid);
    if (at.d > 16) { if (at.d < reach + 60 && (!near || at.d < near.d)) near = { p: line.on(at.s), d: at.d }; continue; }
    for (const way of [1, -1]) {
      const pts: Pt[] = []; for (let s = at.s; s >= 0 && s <= line.length && far(line.on(s), mid) < reach + 75; s += 3 * way) { const p = line.on(s); pts.push({ x: p.x, z: p.z }); }
      if (pts.length > 5) out.push({ points: pts, half: half(road.half) });
    }
  }
  const angle = (a: { points: readonly Pt[] }): number => { const p = a.points[Math.min(a.points.length - 1, 9)]!, q = a.points[0]!; return Math.atan2(p.x - q.x, p.z - q.z); };
  /** Out of town on one's own feet: whichever way is easiest, in the widest gap. */
  const tread = (a: number, most: number): Pt[] => {
    const pts: Pt[] = [mid]; let t = a, p: Pt = mid;
    for (let i = 0; i < most / 4; i++) {
      let best = t, worst = Infinity;
      for (const d of [0, 0.12, -0.12, 0.25, -0.25]) { const x = p.x + Math.sin(t + d) * 9, z = p.z + Math.cos(t + d) * 9, w = Math.abs(land.height(x, z) - land.height(p.x, p.z)) * 1.4 + Math.abs(turnOf(t + d - a)) * 1.6 + Math.abs(d) + (land.wet(x, z) || land.taken?.(x, z) ? 30 : 0); if (w < worst) { worst = w; best = t + d; } }
      if (worst > 25) break;
      t = best; p = { x: p.x + Math.sin(t) * 4, z: p.z + Math.cos(t) * 4 }; pts.push(p);
    }
    return pts;
  };
  // Two that come in side by side are one long before they are here.
  for (let i = out.length - 1; i > 0; i--) if (out.slice(0, i).some((a) => Math.abs(turnOf(angle(a) - angle(out[i]!))) < 0.62)) out.splice(i, 1);
  if (out.length === 0) {
    const a = near ? Math.atan2(near.p.x - mid.x, near.p.z - mid.z) : o.yaw;
    for (const t of [a, a + Math.PI + (rng() - 0.5) * 0.5]) { const p = tread(t, reach + 60); if (p.length > 4) out.push({ points: p, half: 2.7 }); }
  }
  for (let want = (o.most >= 5 ? 3 : 2) - out.length; want > 0; want--) {
    const s = out.map((a) => turnOf(angle(a))).sort((a, b) => a - b); let at = o.yaw, wide = 0;
    s.forEach((a, i) => { const gap = (i + 1 < s.length ? s[i + 1]! : s[0]! + Math.PI * 2) - a; if (gap > wide) { wide = gap; at = a + gap / 2; } });
    const p = tread(at, reach + 60); if (p.length < 8) break;
    out.push({ points: p, half: 2.7 });
  }
  return out;
}

export function layWays(o: TownInput, land: TownLand, rng: Rng): Ways {
  const reach = REACH[o.most]!, net = new Net(land, o.x, o.z), mid = { x: o.x, z: o.z }, all = arms(o, land, reach, rng);
  // The two that are most nearly one road are one street; the others end on it.
  let pair: [number, number] | null = null, straight = -1;
  const lead = (p: readonly Pt[]): number => { const q = p[Math.min(p.length - 1, 7)]!; return Math.atan2(q.x - p[0]!.x, q.z - p[0]!.z); };
  all.forEach((a, i) => all.forEach((b, k) => { if (k <= i) return; const t = Math.abs(turnOf(lead(a.points) - lead(b.points))); if (t > straight) { straight = t; pair = [i, k]; } }));
  const mains: Street[] = [];
  if (pair) {
    const [i, k] = pair as [number, number], a = all[i]!, b = all[k]!;
    mains.push(net.add('main', evenly(rounded([...[...a.points].reverse().filter((_, n) => n % 3 === 0), ...b.points.filter((_, n) => n % 3 === 1)], 2), STEP), 3, [true, true], Math.max(a.half, b.half)));
  } else if (all[0]) mains.push(net.add('main', evenly(all[0].points, STEP), 3, [false, true], all[0].half));
  if (mains.length === 0) return { net, market: null, mains };
  const high = mains[0]!, market = o.most >= 3 ? marketAt(o, land, high, all.filter((_, i) => !(pair as [number, number] | null)?.includes(i)).map((a) => lead(a.points)), rng) : null;
  for (const [i, a] of all.entries()) {
    if ((pair as [number, number] | null)?.includes(i) || (!pair && i === 0)) continue;
    // It comes out at a corner of the market place, if that lies on its side, or straight on the main street.
    const t = lead(a.points), pts = a.points.filter((_, n) => n % 3 === 0); let start: Pt = high.line.on(high.line.near(mid).s), skip = 1;
    if (market) {
      const back = [market.rim[2], market.rim[3]], c = Math.cos(market.yaw + Math.PI), s = Math.sin(market.yaw + Math.PI);
      const over = Array.from({ length: 12 }, (_, i) => mix(start, pts[Math.min(pts.length - 1, 4)]!, i / 11)).some((p) => toRim(market.rim, p) < a.half + 3); if (Math.sin(t) * s + Math.cos(t) * c > 0.25 || over) {
        const q = back.reduce((m, p) => (Math.sin(t) * (p.x - market.x) + Math.cos(t) * (p.z - market.z) > Math.sin(t) * (m.x - market.x) + Math.cos(t) * (m.z - market.z) ? p : m)), other = q === back[0] ? back[1]! : back[0]!, w = WIDTH.main[1] + a.half + 0.4;
        start = mix(q, other, w / far(q, other)); const inside = { x: start.x - s * 1.2, z: start.z - c * 1.2 }, away = { x: start.x + s * 12, z: start.z + c * 12 };
        while (skip < pts.length && far(pts[skip]!, mid) < Math.max(far(away, mid) + 8, 20)) skip++;
        mains.push(net.add('main', evenly(rounded([inside, start, away, ...pts.slice(skip)], 2), STEP), o.most >= 5 ? 5 : 4, [false, true], a.half)); continue;
      }
    }
    mains.push(net.add('main', evenly(rounded([start, ...pts.slice(skip + 1)], 2), STEP), 4, [false, true], a.half));
  }

  // ── The streets behind, and those that lead there ──
  const bad = (p: Pt): boolean => land.wet(p.x, p.z) || !!land.taken?.(p.x, p.z), steep = (p: Pt, q: Pt): boolean => Math.abs(land.height(p.x, p.z) - land.height(q.x, q.z)) / Math.max(0.5, far(p, q)) > 0.42;
  const sound = (l: readonly Pt[]): boolean => l.every((p, i) => !bad(p) && (i === 0 || !steep(p, l[i - 1]!)));
  /** From one street over to another, not quite straight, if the ground lets it and no other is near. */
  const rung = (start: Pt, stop: Pt, most: number): Pt[] | null => {
    const l = far(start, stop); if (l > most || (market && Array.from({ length: 9 }, (_, n) => mix(start, stop, n / 8)).some((p) => toRim(market.rim, p) < 11))) return null;
    const bow = (rng() - 0.5) * 5, nx = -(stop.z - start.z) / l, nz = (stop.x - start.x) / l, m = Math.ceil(l / STEP), pts = Array.from({ length: m + 1 }, (_, n) => { const p = mix(start, stop, n / m), w = Math.sin((n / m) * Math.PI) * bow; return { x: p.x + nx * w, z: p.z + nz * w }; });
    return sound(pts) && !net.streets.some((q) => q.kind !== 'main' && q.line.near(pts[m >> 1]!).d < LEAST) ? pts : null;
  };
  // Every main street from the middle outwards, in order round the town: between two of them lies a quarter.
  const rays = mains.flatMap((street, i): Ray[] => {
    const { line } = street, at = i === 0 ? line.near(mid).s : 0, pts = line.points, cut = line.at.findIndex((l) => l > at);
    const outward = new Line([line.on(at), ...pts.slice(cut)]), inward = i === 0 && at > 20 ? new Line([line.on(at), ...pts.slice(0, cut).reverse()]) : null;
    return [outward, ...(inward ? [inward] : [])].map((l) => { const p = l.on(Math.min(l.length, 34)); return { line: l, street, a: Math.atan2(p.x - mid.x, p.z - mid.z) }; });
  }).sort((a, b) => a.a - b.a);
  const toMains = (p: Pt): number => mains.reduce((d, m) => Math.min(d, m.line.near(p).d), Infinity);
  rays.forEach((a, i) => {
    const b = rays[(i + 1) % rays.length]!; if (a === b) return;
    const wide = i + 1 < rays.length ? b.a - a.a : b.a - a.a + Math.PI * 2, mine = market !== null && (() => { const t = Math.atan2(market.x - mid.x, market.z - mid.z), k = turnOf(t - a.a); return (k < 0 ? k + Math.PI * 2 : k) < wide && toRim(market.rim, mid) < 30; })();
    /** Where one leaves a main street, by its distance from the middle: another one on the other side of it. */
    const stops = (shift: number): number[] => STOPS.map((d, k) => d + shift + (rng() - 0.5) * 4 + (k === 0 && mine ? 3 : 0)).filter((d, k) => o.most >= Math.max(4, k + 4) && d < reach + 2);
    const sides = [{ ray: a, turn: 1, stops: stops(0) }, { ray: b, turn: -1, stops: stops(7) }], swing = rng() * 6.28;
    let before: { line: Line; street: Street }[] = [];
    for (let row = 1; row <= (o.most >= 7 ? 3 : o.most >= 6 ? 2 : 1); row++) {
      const deep = BEHIND * row + (mine ? 6 : 0);
      /** At the same height as a point of the main street, so far behind it. */
      const behind = (side: (typeof sides)[number], d: number): Pt | null => { const p = side.ray.line.on(d), { ux, uz } = side.ray.line.dir(d, 6), w = deep + 2.4 * Math.sin(d * 0.07 + swing + row), q = { x: p.x + uz * side.turn * w, z: p.z - ux * side.turn * w }; return toMains(q) > w - 2.5 ? q : null; };
      const legs = sides.map((side) => {
        const last = Math.min(side.ray.line.length - 2, (side.stops.at(-1) ?? 0) + 11), pts: { p: Pt; d: number }[] = [];
        for (let d = 0; d <= last; d += 4) { const q = behind(side, d); if (q) pts.push({ p: q, d }); }
        return pts;
      });
      const [la, lb] = legs as [{ p: Pt; d: number }[], { p: Pt; d: number }[]]; if (la.length + lb.length < 6) continue;
      // Round the outside of a bend the two do not meet by themselves.
      const inner: Pt[] = []; if (la[0] && lb[0] && far(la[0].p, lb[0].p) > 10) { const t0 = Math.atan2(la[0].p.x - mid.x, la[0].p.z - mid.z), t1 = t0 + ((turnOf(Math.atan2(lb[0].p.x - mid.x, lb[0].p.z - mid.z) - t0) + Math.PI * 2) % (Math.PI * 2)), n = Math.ceil(((t1 - t0) * deep) / 6); if (t1 - t0 < 4) for (let k = 1; k < n; k++) { const t = t0 + ((t1 - t0) * k) / n; inner.push({ x: mid.x + Math.sin(t) * deep, z: mid.z + Math.cos(t) * deep }); } }
      const whole = new Line(evenly(rounded([...[...la].reverse().map((q) => q.p), ...inner, ...lb.map((q) => q.p)].filter((_, k, l) => k % 2 === 0 || k === l.length - 1), 2), STEP));
      // The rungs of the ladder first: whatever lies between two of them is there when the outer one is.
      const rungs: { pts: Pt[]; at: number; from: TownStage }[] = [];
      for (const side of sides) for (const [k, d] of side.stops.entries()) {
        const since = Math.max(4, k + 4, row + 4 - (row === 1 && k === 0 ? 1 : 0)) as TownStage; if (since > o.most) continue;
        // Where it cannot leave because of the ground, the market or another one, it may a few paces on.
        for (const off of [0, 5, -5, 10, -9, 15, 20]) {
          const back = behind(side, d + off); if (!back || far(back, mid) > reach + 14 || whole.near(back).d > 6) continue;
          const end = whole.near(back), stop = whole.on(end.s), start = row === 1 ? side.ray.line.on(d + off) : before.map((q) => { const n = q.line.near({ x: back.x + (rng() - 0.5) * 18, z: back.z + (rng() - 0.5) * 18 }); return { ...q.line.on(n.s), d: n.d }; }).sort((p, q) => p.d - q.d)[0];
          const pts = start && rung(start, stop, deep + 30); if (!pts) continue;
          rungs.push({ pts, at: end.s, from: since }); break;
        }
      }
      // One alone would lead to a dead end: some way on the street comes back to where it started from, wherever that is nearest.
      if (rungs.length === 1) {
        let best: (typeof rungs)[number] | null = null, least = deep + 34;
        for (let t = 2; t < whole.length; t += 4) {
          const stop = whole.on(t); if (Math.abs(t - rungs[0]!.at) < 28 || far(stop, mid) > reach + 16) continue;
          const start = (row === 1 ? mains.map((m) => m.line) : before.map((q) => q.line)).map((l) => { const n = l.near(stop); return { ...l.on(n.s), d: n.d }; }).sort((p, q) => p.d - q.d)[0]!;
          if (start.d >= least || start.d < 14) continue;
          const pts = rung(start, stop, least); if (pts) { best = { pts, at: t, from: Math.max(rungs[0]!.from, far(stop, mid) < REACH[5]! ? 5 : far(stop, mid) < REACH[6]! ? 6 : 7) as TownStage }; least = start.d; }
        }
        if (best) rungs.push(best);
      }
      if (rungs.length < 2) break;
      rungs.sort((p, q) => p.at - q.at);
      const laid: typeof before = [], links = rungs.slice(1).map((q, k) => {
        const p = rungs[k]!, pts = [whole.on(p.at), ...whole.points.filter((_, n) => whole.at[n]! > p.at + 1 && whole.at[n]! < q.at - 1), whole.on(q.at)].map(({ x, z }) => ({ x, z }));
        return q.at - p.at >= 6 && sound(pts) ? { pts, from: Math.max(p.from, q.from) as TownStage, l: q.at - p.at } : null;
      });
      // A side street behind which nothing goes on is none.
      rungs.forEach((q, k) => { if (links[k - 1] || links[k]) net.add(rng() < 0.62 ? 'side' : 'lane', q.pts, q.from); });
      for (const q of links) if (q) { const street = net.add(row === 1 && q.l > 26 ? 'side' : 'lane', q.pts, q.from); laid.push({ line: street.line, street }); }
      if (laid.length === 0) break;
      before = laid;
    }
  });
  return { net, market, mains };
}
interface Ray { line: Line; street: Street; a: number }
/** How far from the middle side streets leave a main street. */
const STOPS = [31, 66, 101, 137];

/** Beside the main street where that is straightest, the ground most level and nobody else comes in: on its own piece of ground, not in the road. */
function marketAt(o: TownInput, land: TownLand, high: Street, others: readonly number[], rng: Rng): Market | null {
  const [w, d] = MARKET[o.most]!, { line } = high, mid = line.near(o).s, off = high.half + high.pave; let best: Market | null = null, worst = Infinity;
  for (const side of [1, -1]) for (let m = -w * 0.72; m <= w * 0.72; m += w / 8) {
    const s = mid + m; if (s < w || s > line.length - w) continue;
    const a = line.on(s - w / 2), b = line.on(s + w / 2), l = far(a, b), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, nx = -uz * side, nz = ux * side, c = line.on(s), bulge = (c.x - (a.x + b.x) / 2) * nx + (c.z - (a.z + b.z) / 2) * nz;
    const at = (u: number, v: number): Pt => ({ x: (a.x + b.x) / 2 + ux * u + nx * (off + Math.max(0, bulge) + v), z: (a.z + b.z) / 2 + uz * u + nz * (off + Math.max(0, bulge) + v) });
    let lo = Infinity, hi = -Infinity, wet = 0; for (let i = -2; i <= 2; i++) for (let k = 0; k <= 4; k++) { const p = at((i * w) / 4, (k * d) / 4), h = land.height(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); if (land.wet(p.x, p.z) || land.taken?.(p.x, p.z)) wet++; }
    const facing = Math.atan2(nx, nz), score = (hi - lo) * 1.2 + Math.abs(bulge) * 5 + Math.abs(m) * 0.12 + wet * 20 - others.reduce((q, t) => q + Math.max(0, Math.cos(t - facing)) * 4, 0) + rng() * 0.4;
    if (score >= worst) continue;
    worst = score;
    // Seen from the ground itself, looking at the street, right is the other way round for the other side.
    const skew = (rng() - 0.5) * 3, d0 = d * (0.92 + rng() * 0.14), d1 = d * (0.92 + rng() * 0.14), left = side > 0 ? -1 : 1;
    const rim: Quad = [at((-w / 2) * left, 0), at((w / 2) * left, 0), at((w / 2) * left + skew, d0), at((-w / 2) * left + skew, d1)];
    const x = (rim[0].x + rim[1].x + rim[2].x + rim[3].x) / 4, z = (rim[0].z + rim[1].z + rim[2].z + rim[3].z) / 4;
    best = { rim, x, z, yaw: Math.atan2(-nx, -nz), hx: w / 2, hz: d / 2 };
  }
  return worst > 40 ? null : best;
}
