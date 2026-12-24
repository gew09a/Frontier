import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import { Grid, Line, clash, far, from, mix, toRim, type Pt, type Quad } from './shape.ts';
import { REACH, type Net, type Ways } from './streets.ts';
import type { Address, Plot, Street, TownInput, TownStage, Use } from './types.ts';

/**
 * Whatever lies between the streets belongs to somebody. Along every side of every street the ground is cut into plots, each
 * with its front to the pavement and as deep as half the block, neighbours sharing one fence. First come those whose place
 * matters (the inn at the market, the smith on the way in, the chapel where there is room for the dead), then houses.
 */

/** One side of a street or of the market place: where fronts may stand. */
interface Side { line: Line; /** 1: to the left of the way it runs. */ turn: 1 | -1; off: number; address: Address; street: Street | null; from: TownStage; /** Stretches still to be had, metres along it. */ free: [number, number][]; /** Metre by metre: could anything stand here? */ ok: boolean[] }
/** Front of a house at the least, at the most; depth at the most, and the least that is still a plot. */
const FRONT: Readonly<Record<Address, readonly [number, number]>> = { market: [7.4, 9.6], main: [7, 10.5], side: [9.5, 14], lane: [11, 17] };
const DEEP: Readonly<Record<Address, number>> = { market: 20, main: 21, side: 19, lane: 18 };
const SHALLOW = 9.5, NARROW = 6.4;

/** What a building needs round it: front, depth, and where it wants to be. `near`: metres from the market, `gate`: from the end of the street instead. */
interface Need { w: number; d: number; at: readonly Address[]; near: number; gate?: true; use?: Use }
const NEEDS: Readonly<Partial<Record<StructureKind, Need>>> = {
  guildhall: { w: 13, d: 14, at: ['market', 'main'], near: 0 }, inn: { w: 15.5, d: 15, at: ['market', 'main'], near: 0 }, store: { w: 10, d: 13, at: ['market', 'main'], near: 0 }, storehouse: { w: 9.6, d: 12, at: ['market', 'main', 'side'], near: 14 },
  smithy: { w: 13.5, d: 14, at: ['main', 'side'], near: 34 }, armory: { w: 10.5, d: 15, at: ['main', 'side'], near: 44 }, chapel: { w: 17, d: 19, at: ['side', 'main', 'lane'], near: 30, use: 'yard' }, stables: { w: 21, d: 16, at: ['main', 'side'], near: 0, gate: true },
  mage_tower: { w: 11, d: 13, at: ['side', 'lane', 'main'], near: 55 }, watch_house: { w: 8.4, d: 9.5, at: ['main', 'side'], near: 0, gate: true }, warehouse: { w: 12.5, d: 13, at: ['side', 'main'], near: 48 }, harbour_house: { w: 12, d: 12, at: ['side', 'main', 'lane'], near: 60 },
  longhouse: { w: 13.6, d: 15, at: ['side', 'lane', 'main'], near: 40, use: 'house' }, lodge: { w: 11, d: 14, at: ['lane', 'side', 'main'], near: 60, use: 'house' }, barn: { w: 14, d: 18, at: ['lane', 'side', 'main'], near: 75 }, keep: { w: 17, d: 20, at: ['side', 'main'], near: 50 }, grand_spire: { w: 18, d: 20, at: ['side', 'main'], near: 45 }, fine_house: { w: 8, d: 16, at: ['market', 'main'], near: 16, use: 'house' },
};
export const isPlaced = (k: StructureKind): boolean => NEEDS[k] !== undefined;
/** Houses by the name an author gives them; any plot will do. */
export const HOMES: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'townhouse']);

export interface Cut { plots: Plot[]; missing: string[] }

export function cutPlots(o: TownInput, ways: Ways, rng: Rng): Cut {
  const { net, market } = ways, { land } = net, plots: Plot[] = [], missing: string[] = [], grid = new Grid<Plot>(16), mid: Pt = market ?? o;
  const sides: Side[] = [];
  if (market) for (const [i, k] of [[1, 2], [2, 3], [3, 0]] as const) sides.push({ line: new Line([market.rim[i], market.rim[k]]), turn: 1, off: 0, address: 'market', street: null, from: 3, free: [], ok: [] });
  // The outline may run either way round: outside is where the middle is not.
  for (const s of sides) { const m = s.line.on(s.line.length / 2), q = { x: m.x + m.uz * 2, z: m.z - m.ux * 2 }; if (market && toRim(market.rim, q) < 0) s.turn = -1; }
  for (const s of [...net.streets].sort((a, b) => a.from - b.from || rank(a) - rank(b) || a.id - b.id)) for (const turn of [1, -1] as const) sides.push({ line: s.line, turn, off: s.half + s.pave, address: s.kind, street: s, from: s.from, free: [], ok: [] });

  /** The point `out` metres behind the front, `at` metres along the side. The normal is taken over some metres, or on a bend plots would cross. */
  const spot = (s: Side, at: number, back: number): Pt => { const p = s.line.on(at), d = s.address === 'market' ? p : s.line.dir(at, 4), w = s.off + back; return { x: p.x + d.uz * s.turn * w, z: p.z - d.ux * s.turn * w }; };
  const quadAt = (s: Side, a: number, b: number, deep: number): Quad => { const [l, r] = s.turn === 1 ? [a, b] : [b, a]; return [spot(s, l, 0), spot(s, r, 0), spot(s, r, deep), spot(s, l, deep)]; };
  const clear = (s: Side, q: Quad): boolean => {
    const n = Math.max(2, Math.ceil(far(q[0], q[1]) / 3)), m = Math.max(2, Math.ceil(far(q[1], q[2]) / 3)), [a, b, c0, d] = q, p = { x: 0, z: 0 };
    // The far edge first: that is where most of them fail.
    for (let k = m; k >= 0; k--) for (let i = 0; i <= n; i++) {
      const u = i / n, v = k / m, w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w11 = u * v, w01 = (1 - u) * v; p.x = a.x * w00 + b.x * w10 + c0.x * w11 + d.x * w01; p.z = a.z * w00 + b.z * w10 + c0.z * w11 + d.z * w01;
      if (net.edge(p) < -0.12 || (market && toRim(market.rim, p) < -0.12) || land.wet(p.x, p.z) || land.taken?.(p.x, p.z)) return false;
    }
    // Neither folded nor so askew that no house would stand on it.
    if (far(q[3], q[2]) < far(q[0], q[1]) * 0.5) return false;
    const c = { x: (q[0].x + q[2].x) / 2, z: (q[0].z + q[2].z) / 2 }; for (const p of [...q, c]) for (const t of grid.at(p.x, p.z)) if (clash(t.quad, q, -0.14)) return false;
    let lo = Infinity, hi = -Infinity; for (const p of q) { const h = land.height(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return hi - lo < 4.2;
  };
  /** The same for a plot that is there already and wants to be larger. */
  const alone = (p: Plot, q: Quad): boolean => {
    for (let i = 0; i < 4; i++) for (const t of [0, 0.34, 0.67]) { const o = mix(q[i]!, q[(i + 1) % 4]!, t); if (net.edge(o) < -0.12 || land.wet(o.x, o.z) || land.taken?.(o.x, o.z) || (market && toRim(market.rim, o) < -0.12)) return false; for (const u of grid.at(o.x, o.z)) if (u !== p && clash(u.quad, q, -0.14)) return false; }
    let lo = Infinity, hi = -Infinity; for (const c of q) { const h = land.height(c.x, c.z); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 5;
  };
  /** How deep a plot may go here: half way to the next street behind it, if there is one. */
  const most = (s: Side, a: number, b: number): number => {
    let deep = DEEP[s.address];
    for (const t of [0.15, 0.5, 0.85]) { const at = a + (b - a) * t; for (let k = 8; k < DEEP[s.address] * 2 + 4; k += 1.5) if (net.edge(spot(s, at, k)) < 0) { deep = Math.min(deep, k / 2); break; } }
    return deep;
  };
  const fit = (s: Side, a: number, b: number, least: number, want = 99): Quad | null => { for (let d = Math.min(want, Math.max(least, most(s, a, b))); d >= least - 0.01; d -= 1.5) { const q = quadAt(s, a, b, d); if (clear(s, q)) return q; } return null; };
  const take = (s: Side, a: number, b: number, q: Quad, use: Use, kind: StructureKind | null): Plot => {
    const m = mix(q[0], q[1], 0.5), w = far(q[0], q[1]), back = mix(q[3], q[2], 0.5), yaw = Math.atan2(-(q[1].z - q[0].z), q[1].x - q[0].x);
    const p: Plot = { id: plots.length, quad: q, address: s.address, x: m.x, z: m.z, yaw, w, d: far(m, back), from: s.from, seed: Math.floor(rng() * 1e9), use, kind, street: s.street?.id ?? -1 };
    plots.push(p); const xs = q.map((c) => c.x), zs = q.map((c) => c.z); grid.add(p, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    for (let i = Math.max(0, Math.floor(a + 0.05)); i < Math.min(s.ok.length, Math.ceil(b - 0.05)); i++) s.ok[i] = false;
    // Whatever faces another street and comes up against this one has a little less to choose from.
    for (const t of sides) { let less = t === s; if (t !== s) for (let i = 0; i < t.ok.length; i++) if (t.ok[i]) { const o = spot(t, i + 0.5, 4); if (far(o, m) < 34 && clash(q, quadAt(t, i, i + 1, SHALLOW), -0.14)) { t.ok[i] = false; less = true; } } if (less) stretches(t); }
    return p;
  };
  const stretches = (s: Side): void => { s.free = []; let begin = -1; for (let i = 0; i <= s.ok.length; i++) { const ok = i < s.ok.length && s.ok[i]!; if (ok && begin < 0) begin = i; if (!ok && begin >= 0) { if (i - begin > NARROW) s.free.push([begin, i]); begin = -1; } } };
  /** Where along a side anything could stand at all. */
  const survey = (s: Side): void => { s.ok = Array.from({ length: Math.floor(s.line.length) }, (_, i) => clear(s, quadAt(s, i, i + 1, SHALLOW))); stretches(s); };
  for (const s of sides) survey(s);
  // Along the road out of town there are fields, not fronts.
  for (const s of sides) if (s.street?.kind === 'main') { s.ok = s.ok.map((v, i) => v && far(spot(s, i + 0.5, 0), o) < REACH[o.most]! + 9); stretches(s); }

  // ── Those whose place matters ──
  const counts = new Map<string, number>();
  const wanted = o.wanted.flatMap((w) => { const [kind, n = '1'] = w.split('*'); return Array.from({ length: Number(n) }, () => kind as StructureKind); });
  for (const kind of wanted) {
    const need = NEEDS[kind]; if (!need) continue;
    const nth = counts.get(kind) ?? 0; counts.set(kind, nth + 1);
    let best: { s: Side; a: number; q: Quad } | null = null, worst = Infinity;
    for (const s of sides) {
      const rank = need.at.indexOf(s.address); if (rank < 0 || s.from > o.stage) continue;
      for (const [x, y] of s.free) for (let a = x; a + need.w <= y + 0.01; a += Math.min(2.5, Math.max(0.5, y - x - need.w))) {
        const m = spot(s, a + need.w / 2, 0), d = far(m, mid), end = need.gate ? REACH[o.stage]! - 8 - d : 0;
        // A corner is worth something to whoever sells, and the second smith goes where the first one is not.
        const other = plots.reduce((n, p) => (p.kind === kind ? Math.min(n, far(p, m)) : n), 80), corner = Math.min(a - x, y - a - need.w) < 0.6 ? 2 : 0, left = Math.min(a - x || 9, y - a - need.w || 9), waste = left < NARROW ? 4 : 0;
        const score = rank * 14 + (need.gate ? Math.abs(end) * 0.8 : Math.abs(d - need.near) * 0.5) + (80 - other) * 0.4 - corner + waste + rng() * 3;
        if (score >= worst) continue;
        const q = fit(s, a, a + need.w, need.d - 2, need.d + 5); if (q) { best = { s, a, q }; worst = score; }
      }
    }
    if (best) { take(best.s, best.a, best.a + need.w, best.q, need.use ?? 'trade', kind); } else missing.push(kind);
  }

  // ── And houses on what is left, no gap between them ──
  for (const s of sides) {
    const [lo, hi] = FRONT[s.address];
    for (const [x, y] of [...s.free]) {
      const cuts: number[] = []; let left = y - x; while (left > 0) { const w = lo + rng() * (hi - lo); cuts.push(w); left -= w; }
      // As many as there are, a little wider or narrower each, so that they end where the street does.
      const sum = cuts.reduce((a, b) => a + b, 0); let k = (y - x) / sum; if (k < 0.8 && cuts.length > 1) { cuts.pop(); k = (y - x) / cuts.reduce((a, b) => a + b, 0); }
      let at = x;
      for (const c of cuts) {
        const w = c * k; let q = w >= NARROW - 0.6 ? fit(s, at, at + w, SHALLOW) : null, a = at, b = at + w;
        if (!q) for (const [u, v] of [[1.5, 0], [0, 1.5], [3, 0], [0, 3]] as const) if (w - u - v >= NARROW && (q = fit(s, at + u, at + w - v, SHALLOW))) { a = at + u; b = at + w - v; break; }
        if (q) take(s, a, b, q, 'house', null);
        at += w;
      }
    }
  }
  // ── Nothing between two gardens belongs to nobody: whoever has room behind him takes it ──
  for (let round = 0; round < 7; round++) for (const p of plots) {
    if (p.kind === null || p.kind === 'chapel' || p.d < 14) for (const [i, k] of round % 2 ? [[2, 3]] as const : [[2, 3], [1, 0]] as const) {
      const q = [...p.quad] as [Pt, Pt, Pt, Pt];
      if (i === 2) { const l = far(q[0], q[3]), m = far(q[1], q[2]); if (p.d > 29) continue; q[2] = mix(q[1], q[2], (m + 1.4) / m); q[3] = mix(q[0], q[3], (l + 1.4) / l); } else {
        // At a corner or beside a gap also a step to the side, front and back alike.
        const side = round % 4 === 0 ? 1 : -1, w = far(q[0], q[1]), t = 1 + 0.8 / w; if (p.w > 17) continue;
        if (side > 0) { q[1] = mix(q[0], q[1], t); q[2] = mix(q[3], q[2], t); } else { q[0] = mix(q[1], q[0], t); q[3] = mix(q[2], q[3], t); }
      }
      if (!alone(p, q)) continue;
      (p as { quad: Quad }).quad = q; const m = mix(q[0], q[1], 0.5); p.x = m.x; p.z = m.z; p.w = far(q[0], q[1]); p.d = far(m, mix(q[2], q[3], 0.5));
      const xs = q.map((c) => c.x), zs = q.map((c) => c.z); grid.add(p, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); void k;
    }
  }
  settle(o, plots, mid);
  return { plots, missing };
}
const rank = (s: Street): number => (s.kind === 'main' ? 0 : s.kind === 'side' ? 1 : 2);

/** So many houses stand at each stage; the nearest to the market came first. */
const HOUSES: readonly number[] = [0, 0, 0, 9, 24, 62, 150, 400];
function settle(o: TownInput, plots: Plot[], mid: Pt): void {
  const way = (p: Plot): number => far(p, mid) + { market: 0, main: 4, side: 12, lane: 16 }[p.address] + (p.seed % 9);
  let stage = 3 as TownStage, n = 0;
  for (const p of plots.filter((q) => q.kind === null).sort((a, b) => way(a) - way(b))) {
    while (stage < 7 && (n >= HOUSES[stage]! || way(p) > REACH[stage]! + 26)) stage++;
    p.from = Math.max(p.from, stage) as TownStage; n++;
  }
  // Nobody lives beside a plot nobody has wanted: at the edge of town it stays a garden.
  void o;
}
/** Metres from one side of the plot to the other, so far behind its front. */
export const widthAt = (p: Plot, back: number): number => { const t = Math.min(1, back / p.d); return far(mix(p.quad[0], p.quad[3], t), mix(p.quad[1], p.quad[2], t)); };
export const boxOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => { const f = FOOTPRINTS[kind]; return f.k === 'none' ? { hx: 1, hz: 1 } : f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.hx * (f.k === 'box' ? s : 1), hz: f.hz }; };
export { from };
export type { Net };
