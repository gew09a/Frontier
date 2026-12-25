import { atan2, sq } from '../exact.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import { Grid, Line, clash, deepIn, evenly, far, from, mix, toRim, type Pt, type Quad } from './shape.ts';
import { REACH, halfAt, type Net, type Ways } from './streets.ts';
import type { Address, LotSize, Plot, Steps, Street, TownInput, TownStage, Use } from './types.ts';
import { straightAhead } from './views.ts';

/**
 * Whatever lies between the streets belongs to somebody. In a town the front is what costs money: plots are as narrow as a house
 * and as long as a morning's work, from the high street back to the lane behind the gardens. In a village there is room: a
 * toft with house, byre and yard and behind it the croft, three or four farms side by side where the first brothers settled,
 * then a gap, then the next ones. First come those whose place matters (the inn where the carts stop, the smith where a
 * spark does no harm, the church where there is room for the dead), then everybody else.
 */

/** One side of a street or of the market place: where fronts may stand. */
interface Side { line: Line; /** 1: to the left of the way it runs. */ turn: 1 | -1; address: Address; street: Street | null; from: TownStage; /** Stretches still to be had, metres along it. */ free: [number, number][]; /** Metre by metre: could anything stand here? And the ground that would take. */ ok: boolean[]; slab: Quad[] }
/** Front at the least and at the most; depth at the most; the least depth that is still a plot; and the narrowest front. */
interface Cloth { front: Readonly<Record<Address, readonly [number, number]>>; deep: Readonly<Record<Address, number>>; least: number; narrow: number }
const TOWN: Cloth = { front: { market: [4.95, 6.1], main: [4.95, 6.3], side: [5.2, 8.6], lane: [9.5, 15] }, deep: { market: 45, main: 45, side: 17, lane: 21 }, least: 9.6, narrow: 4.75 };
/** In a city every front is somebody's living: narrow wherever it is, and no deeper than a yard with a workshop. */
const CITY: Cloth = { front: { market: [4.9, 5.9], main: [4.9, 5.9], side: [4.9, 6.2], lane: [5, 7] }, deep: { market: 32, main: 30, side: 15, lane: 15 }, least: 9.6, narrow: 4.75 };
const LAND: Cloth = { front: { market: [12.5, 17], main: [12.5, 18.5], side: [13, 19], lane: [13, 20] }, deep: { market: 46, main: 46, side: 44, lane: 40 }, least: 15.5, narrow: 11.6 };
/** Round houses, tents and huts on stilts do not stand wall to wall: a town of those has air between them. */
const AIRY: Cloth = { front: { market: [9.2, 12.5], main: [9.2, 13], side: [9.4, 13.5], lane: [10.5, 16] }, deep: { market: 27, main: 29, side: 17, lane: 22 }, least: 11, narrow: 8.6 };
/** Beside the mouth of a side street plots are short, or nobody could live in it. */
const CORNER = 17.5;

/** What a building needs round it: front, depth, and where it wants to be. `near`: metres from the market, `gate`: from the end of the street instead. */
interface Need { w: number; d: number; /** On the land everything has more room. */ land?: readonly [number, number]; at: readonly Address[]; near: number; gate?: true; use?: Use }
const NEEDS: Readonly<Partial<Record<StructureKind, Need>>> = {
  guildhall: { w: 12, d: 15, at: ['market', 'main'], near: 0 }, inn: { land: [18.5, 22], w: 14, d: 17, at: ['market', 'main'], near: 0 }, store: { land: [12, 16], w: 9, d: 14, at: ['market', 'main'], near: 0 }, storehouse: { land: [11.5, 15], w: 7.6, d: 13, at: ['market', 'main', 'side'], near: 14 },
  smithy: { land: [15.5, 18], w: 12.5, d: 15, at: ['main', 'side', 'lane'], near: 52 }, armory: { w: 10.5, d: 15, at: ['main', 'side'], near: 44 }, chapel: { land: [20, 24], w: 19, d: 24, at: ['market', 'side', 'lane', 'main'], near: 26, use: 'yard' }, stables: { w: 21, d: 16, at: ['main', 'side'], near: 0, gate: true },
  mage_tower: { w: 11, d: 13, at: ['side', 'lane', 'main'], near: 55 }, watch_house: { w: 8.4, d: 9.5, at: ['main', 'side'], near: 0, gate: true }, warehouse: { w: 12.5, d: 13, at: ['side', 'main'], near: 48 }, harbour_house: { w: 12, d: 12, at: ['side', 'main', 'lane'], near: 60 },
  longhouse: { w: 13.6, d: 15, at: ['side', 'lane', 'main'], near: 40, use: 'house' }, lodge: { w: 11, d: 14, at: ['lane', 'side', 'main'], near: 60, use: 'house' }, barn: { w: 14, d: 18, at: ['lane', 'side', 'main'], near: 75 }, keep: { w: 17, d: 20, at: ['side', 'main'], near: 50 }, grand_spire: { w: 18, d: 20, at: ['side', 'main'], near: 45 }, fine_house: { w: 6.2, d: 18, at: ['market', 'main'], near: 16, use: 'house' }, tree_ring: { w: 11.5, d: 10.5, at: ['side', 'main', 'lane'], near: 62, use: 'yard' }, mead_hall: { land: [17, 25], w: 12, d: 22, at: ['market', 'main'], near: 0 }, lava_forge: { land: [15.5, 18], w: 12.5, d: 15, at: ['main', 'side', 'lane'], near: 52 }, watchtower: { land: [8.6, 10], w: 6.4, d: 9.8, at: ['main', 'side', 'lane'], near: 0, gate: true }, round_tower: { land: [9.6, 11], w: 7.4, d: 10, at: ['main', 'side', 'lane'], near: 0, gate: true }, mine_entrance: { land: [13, 15], w: 11, d: 13, at: ['lane', 'side', 'main'], near: 70 }, tomb_gate: { land: [16, 14], w: 14, d: 12, at: ['market', 'main', 'side'], near: 20 }, tithe_barn: { land: [28, 30], w: 24, d: 26, at: ['lane', 'main', 'market'], near: 44, use: 'yard' },
};
/** What can be seen over the roofs, the tallest first. */
export const LANDMARKS: readonly StructureKind[] = ['mage_tower', 'keep', 'chapel', 'guildhall'];
/** Houses that have a side wall worth something when they stand on a corner. */
export const CORNERED: ReadonlySet<StructureKind> = new Set<StructureKind>(['high_house', 'merchant_house', 'gable_house', 'townhouse', 'fine_house']);
/** What is kept for somebody (`TownInput.lots`): large enough for whatever of that size may come, and near where people come past. Each one of a size lies a little further out than the one before. */
const KEPT: Readonly<Record<LotSize, Need & { step: number }>> = {
  s: { w: 9.8, d: 12.5, at: ['main', 'side', 'market'], near: 34, step: 17 }, m: { w: 15.6, d: 17.5, at: ['market', 'main', 'side'], near: 14, step: 9 }, l: { w: 18.6, d: 20.5, at: ['market', 'main', 'side'], near: 16, step: 18 },
};
/** Whatever else is too large for a corner gets a plot with room round it. */
const LARGE = 1.45;
const needOf = (k: StructureKind): Need | undefined => { const own = NEEDS[k]; if (own || HOMES.has(k) || ELSEWHERE.has(k) || APART.has(k)) return own; const { hx, hz } = boxOf(k); return Math.max(hx, hz) >= LARGE && FOOTPRINTS[k].k !== 'none' ? { w: Math.max(6.2, hx * 2 + 2.6), d: Math.max(9.8, hz * 2 + 5), at: ['side', 'lane', 'main', 'market'], near: 34 } : undefined; };
export const isPlaced = (k: StructureKind): boolean => needOf(k) !== undefined;
/** Houses as they are built elsewhere (`TownInput.homes`); and what has its place on the market, at the water or outside the walls, whatever its size. */
export const ELSEWHERE: ReadonlySet<StructureKind> = new Set<StructureKind>(['root_house', 'tree_house', 'yurt', 'rider_tent', 'wagon_house', 'stilt_house', 'stilt_hut', 'reed_hut', 'mud_house', 'hide_hut', 'ruin_house', 'tent']);
const APART: ReadonlySet<StructureKind> = new Set<StructureKind>(['well', 'statue', 'fountain', 'market', 'waystone', 'market_cross', 'tolbooth', 'windmill', 'haystack', 'scarecrow', 'burrow_hut', 'crypt', 'field', 'dock', 'rowboat', 'fish_rack', 'campfire', 'cart', 'log_pile', 'horse_line', 'net_rack', 'fence', 'banner', 'gibbet', 'notice_board', 'cistern', 'altar_stone', 'awning']);
/** Houses by the name an author gives them; any plot will do. */
export const HOMES: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'townhouse']);

/** What is wanted, one by one, and the stage from which on; 0: now. `if`: only where there is room for people besides. */
export const askedFor = (o: TownInput): { kind: StructureKind; from: TownStage | 0; if: boolean }[] => o.wanted.flatMap((w) => { const [what, at = '0'] = w.replace('?', '').split('@'), [kind, n = '1'] = what!.split('*'); return Array.from({ length: Number(n) }, () => ({ kind: kind as StructureKind, from: Number(at) as TownStage | 0, if: w.includes('?') })); });

/**
 * A village that is going to be a town. Where a row of narrow houses will stand one day there is a farm now, as wide as two or three
 * of them: when the town comes, a son sells the front of it, and then another one. Borders stay where they were.
 */
export function undivided(plots: readonly Plot[]): Plot[] {
  const out: Plot[] = [], left = plots.filter((p) => p.kind !== null || p.lot !== undefined || (p.address === 'lane' && p.w > 9.4) || p.w > 12), rest = plots.filter((p) => !left.includes(p)); out.push(...left);
  while (rest.length) {
    const run = [rest.shift()!]; let w = run[0]!.w;
    for (let more = true; more && w < 12.4;) { more = false; for (const [i, q] of rest.entries()) { const a = run[0]!, b = run[run.length - 1]!, l = far(q.quad[1], a.quad[0]) < 1.2, r = far(b.quad[1], q.quad[0]) < 1.2; if (!l && !r) continue; if (l) run.unshift(q); else run.push(q); w += q.w; rest.splice(i, 1); more = true; break; } }
    const a = run[0]!, b = run[run.length - 1]!, quad: Quad = [a.quad[0], b.quad[1], b.quad[2], a.quad[3]], m = mix(quad[0], quad[1], 0.5), wide = far(quad[0], quad[1]);
    out.push(run.length === 1 ? a : { ...a, quad, x: m.x, z: m.z, yaw: atan2(-(quad[1].z - quad[0].z), quad[1].x - quad[0].x), w: wide, d: far(m, mix(quad[2], quad[3], 0.5)), address: 'lane' });
  }
  return out;
}

export interface Cut { plots: Plot[]; missing: string[] }

export function* cutPlots(o: TownInput, ways: Ways, rng: Rng): Steps<Cut> {
  const { net, market } = ways, { land } = net, cloth = o.most <= 4 ? LAND : o.homes?.length ? AIRY : o.most >= 6 ? CITY : TOWN, { least: SHALLOW, narrow: NARROW } = cloth, lanes = net.streets.filter((q) => q.kind === 'lane'), across = net.streets.filter((q) => q.kind === 'side'), plots: Plot[] = [], missing: string[] = [], grid = new Grid<Plot>(16), mid: Pt = market ?? o;
  const sides: Side[] = [], grows = o.lots !== undefined;
  if (market) for (const l of market.sides) sides.push({ line: new Line(evenly(l, 1)), turn: 1, address: 'market', street: null, from: 3, free: [], ok: [], slab: [] });
  // The outline may run either way round: outside is where the middle is not.
  for (const s of sides) { const m = s.line.on(s.line.length / 2), q = { x: m.x + m.uz, z: m.z - m.ux }; if (market && toRim(market.rim, q) < 0) s.turn = -1; }
  for (const s of [...net.streets].sort((a, b) => a.from - b.from || rank(a) - rank(b) || a.id - b.id)) for (const turn of [1, -1] as const) sides.push({ line: s.line, turn, address: s.kind, street: s, from: s.from, free: [], ok: [], slab: [] });

  /** The point `out` metres behind the front, `at` metres along the side. The normal is taken over many metres, or on a bend plots would cross. */
  /** Where on the side one stands, and which way its front looks: a plot asks that for the same two ends again and again, deeper each time. */
  interface Stand { x: number; z: number; nx: number; nz: number; w: number }
  const stands = new Map<Side, Map<number, Stand>>();
  const stand = (s: Side, at: number): Stand => {
    let m = stands.get(s); if (!m) stands.set(s, m = new Map()); let q = m.get(at); if (q) return q;
    const p = s.line.on(at), d = s.line.dir(at, s.street ? (cloth === LAND ? 11 : 5) : cloth === LAND ? 7 : 2.5); m.set(at, q = { x: p.x, z: p.z, nx: d.uz * s.turn, nz: d.ux * s.turn, w: s.street ? halfAt(s.street, at) : 0 }); return q;
  };
  const spot = (s: Side, at: number, back: number): Pt => { const q = stand(s, at), w = q.w + back; return { x: q.x + q.nx * w, z: q.z - q.nz * w }; };
  /** `set`: so far behind the edge of the street, because that bends and a front does not. */
  const quadAt = (s: Side, a: number, b: number, deep: number, set = 0): Quad => { const [l, r] = s.turn === 1 ? [a, b] : [b, a]; return [spot(s, l, set), spot(s, r, set), spot(s, r, deep), spot(s, l, deep)]; };
  /** How far one would have to go into the market place; nobody asks who is not near it. */
  const reachM = market ? Math.max(...market.rim.map((c) => far(c, market))) + 1 : 0, inMarket = (p: Pt): boolean => market !== null && sq(p.x - market.x) + sq(p.z - market.z) < reachM * reachM && deepIn(market.rim, p, 0.12);
  /** `sides`: along both sides somebody has looked already. */
  const clear = (s: Side, q: Quad, sides = false): boolean => {
    const n = Math.max(2, Math.ceil(far(q[0], q[1]) / 3)), m = Math.max(2, Math.ceil(far(q[1], q[2]) / 3)), [a, b, c0, d] = q, p = { x: 0, z: 0 };
    // The far edge first: that is where most of them fail.
    for (let k = m; k >= 0; k--) for (let i = sides ? 1 : 0; i <= (sides ? n - 1 : n); i++) {
      const u = i / n, v = k / m, w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w11 = u * v, w01 = (1 - u) * v; p.x = a.x * w00 + b.x * w10 + c0.x * w11 + d.x * w01; p.z = a.z * w00 + b.z * w10 + c0.z * w11 + d.z * w01;
      if (net.edge(p) < -0.12 || inMarket(p) || land.wet(p.x, p.z) || land.taken?.(p.x, p.z) || (grows && net.onRoad(p))) return false;
    }
    // Neither folded nor so askew that no house would stand on it.
    if (far(q[3], q[2]) < far(q[0], q[1]) * 0.42) return false;
    const c = { x: (q[0].x + q[2].x) / 2, z: (q[0].z + q[2].z) / 2 }; for (const p of [...q, c]) for (const t of grid.at(p.x, p.z)) if (clash(t.quad, q, -0.14)) return false;
    let lo = Infinity, hi = -Infinity; for (const p of q) { const h = land.height(p.x, p.z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    return hi - lo < (o.most <= 4 ? 8 : 6.5);
  };
  /** Something on the way from the front of a slab to its back, where `clear` would look too. */
  const blocked = (a: Pt, b: Pt): boolean => { const m = Math.max(2, Math.ceil(far(a, b) / 3)); for (let k = m; k >= 0; k--) { const v = k / m, p = { x: a.x * (1 - v) + b.x * v, z: a.z * (1 - v) + b.z * v }; if (net.edge(p) < -0.12 || inMarket(p) || land.wet(p.x, p.z) || land.taken?.(p.x, p.z)) return true; } return false; };
  /** The same for a plot that is there already and wants to be larger. */
  const alone = (p: Plot, q: Quad): boolean => {
    for (let i = 0; i < 4; i++) for (const t of [0, 0.34, 0.67]) { const o = mix(q[i]!, q[(i + 1) % 4]!, t); if (net.edge(o) < -0.12 || land.wet(o.x, o.z) || land.taken?.(o.x, o.z) || inMarket(o) || (grows && net.onRoad(o))) return false; for (const u of grid.at(o.x, o.z)) if (u !== p && clash(u.quad, q, -0.14)) return false; }
    let lo = Infinity, hi = -Infinity; for (const c of q) { const h = land.height(c.x, c.z); lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < 8;
  };
  /** How deep a plot may go here: to the lane behind it, or half way to the next street; and short beside a side street. */
  const most = (s: Side, a: number, b: number): number => {
    let deep = cloth.deep[s.address];
    for (const t of [0.12, 0.5, 0.88]) {
      const at = a + (b - a) * t; if (o.most >= 5 && s.address !== 'side' && across.some((q) => q !== s.street && q.line.closer(spot(s, at, 9), CORNER + 2))) deep = Math.min(deep, CORNER);
      for (let k = 8; k < cloth.deep[s.address] * 2 + 4; k += 1.2) { const p = spot(s, at, k); if (net.edge(p) < 0) { deep = Math.min(deep, o.most >= 5 && lanes.some((q) => q.line.closer(p, 2.4)) ? k - 1.4 : k / 2); break; } }
    }
    return deep;
  };
  const bends = (s: Side, a: number, b: number): number => { const l = spot(s, a, 0), r = spot(s, b, 0), w = far(l, r) || 1; let most = 0; for (const t of [0.25, 0.5, 0.75]) { const p = spot(s, a + (b - a) * t, 0), q = spot(s, a + (b - a) * t, 1), m = mix(l, r, t); most = Math.max(most, (p.x - m.x) * (q.x - p.x) + (p.z - m.z) * (q.z - p.z)); } return w > 3 ? most : 0; };
  const fit = (s: Side, a: number, b: number, least: number, want = 99): Quad | null => { const set = bends(s, a, b); if (set > 4) return null; const deepest = Math.min(want, Math.max(least, most(s, a, b))); for (const more of [0.02, 0.5]) for (let d = deepest; d >= least - 0.01; d -= 2) { const q = quadAt(s, a, b, d + set, set + more); if (clear(s, q)) return q; } return null; };
  const take = (s: Side, a: number, b: number, q: Quad, use: Use, kind: StructureKind | null): Plot => {
    const m = mix(q[0], q[1], 0.5), w = far(q[0], q[1]), back = mix(q[3], q[2], 0.5), yaw = atan2(-(q[1].z - q[0].z), q[1].x - q[0].x);
    const p: Plot = { id: plots.length, quad: q, address: s.address, x: m.x, z: m.z, yaw, w, d: far(m, back), from: s.from, seed: Math.floor(rng() * 1e9), use, kind, street: s.street?.id ?? -1 };
    plots.push(p); const xs = q.map((c) => c.x), zs = q.map((c) => c.z); grid.add(p, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
    for (let i = Math.max(0, Math.floor(a + 0.05)); i < Math.min(s.ok.length, Math.ceil(b - 0.05)); i++) s.ok[i] = false;
    // Whatever faces another street and comes up against this one has a little less to choose from.
    for (const t of sides) { let less = t === s; if (t !== s) for (let i = 0; i < t.ok.length; i++) if (t.ok[i]) { const u = t.slab[i]!; if (Math.abs(u[0].x - m.x) < 48 && Math.abs(u[0].z - m.z) < 48 && far(u[0], m) < 48 && clash(q, u, -0.14)) { t.ok[i] = false; less = true; } } if (less) stretches(t); }
    return p;
  };
  const stretches = (s: Side): void => { s.free = []; let begin = -1; for (let i = 0; i <= s.ok.length; i++) { const ok = i < s.ok.length && s.ok[i]!; if (ok && begin < 0) begin = i; if (!ok && begin >= 0) { if (i - begin > NARROW) s.free.push([begin, i]); begin = -1; } } };
  /** Where along a side anything could stand at all. */
  const survey = (s: Side): void => { s.slab = Array.from({ length: Math.floor(s.line.length) }, (_, i) => quadAt(s, i, i + 1, SHALLOW)); let last: Pt | null = null, bad = false; s.ok = s.slab.map((q) => {
    // One metre beside the next: where the last one ended this one begins, and what is wrong there has been found already.
    const [a, d, e, f] = s.turn === 1 ? [q[0], q[3], q[1], q[2]] : [q[1], q[2], q[0], q[3]], begun = last !== null && last.x === a.x && last.z === a.z ? bad : blocked(a, d);
    last = e; bad = blocked(e, f); return !begun && !bad && clear(s, q, true);
  }); stretches(s); };
  for (const s of sides) { survey(s); yield; }
  // Along the road out of town there are fields, not fronts.
  for (const s of sides) if (s.street?.kind === 'main') { s.ok = s.ok.map((v, i) => v && far(spot(s, i + 0.5, 0), o) < REACH[o.most]! + 9); stretches(s); }

  // ── Those whose place matters ──
  const counts = new Map<string, number>(), asked = askedFor(o), high = o.most >= 6 ? LANDMARKS.find((k) => asked.some((q) => q.kind === k)) : undefined, first = high ? asked.findIndex((q) => q.kind === high) : -1;
  // A city has something that stands above its roofs, and it stands where the high street leads to. So it chooses before everybody.
  if (first > 0) asked.unshift(...asked.splice(first, 1));
  const all: { kind: StructureKind | null; from: TownStage | 0; if: boolean; lot?: string; size?: LotSize }[] = [...asked, ...(o.lots ?? []).map((l) => ({ kind: null, from: l.from, if: true, lot: l.name, size: l.size }))];
  for (const { kind, from: since, if: spare, lot: kept, size } of all) {
    // Six families first, then a church.
    if (spare && !kept && sides.reduce((n, q) => n + q.free.reduce((m, [x, y]) => m + y - x, 0), 0) < cloth.front.main[1] * 7) continue;
    // It gets its place now, even if it comes later: nobody will move for it.
    const then = (since || o.stage) as TownStage; yield;
    /* What may only come in a town goes into a side street, but for the hall: or the high street of the hamlet would be one gap beside the other. */
    const off = size !== undefined && since >= 5 && !(size === 'l' && !counts.has('l')), plain = size ? { ...KEPT[size], near: KEPT[size].near + KEPT[size].step * (counts.get(size) ?? 0) + (off ? 16 : 0), ...(off ? { at: ['side', 'main', 'market', 'lane'] as const } : {}) } : needOf(kind!); if (!plain) continue; const wish: Need = o.most <= 4 ? { ...plain, at: [...new Set([...plain.at, 'lane' as const])], w: plain.land?.[0] ?? plain.w + 4, d: plain.land?.[1] ?? plain.d + 5 } : plain;
    const name = size ?? kind!, nth = counts.get(name) ?? 0; counts.set(name, nth + 1); const mark = kind === high && nth === 0, ideal: Need = mark ? { ...wish, at: ['market', 'main', 'side', 'lane'], near: 26 } : wish; let need = ideal;
    let best: { s: Side; a: number; q: Quad } | null = null, worst = Infinity;
    // Ground that has been promised to somebody is found: if not the best, then a little less of it, out in a lane, or where a street comes only later.
    for (const tight of size ? [1, 0.89, 0.8, 0.79] : [1]) { if (best) break; const seat: Need = tight === 1 ? ideal : { ...ideal, w: ideal.w * tight, d: ideal.d * tight, at: ['market', 'main', 'side', 'lane'] }; need = seat;
    for (const s of sides) {
      const rank = seat.at.indexOf(s.address); if (rank < 0 || (s.from > then && tight !== 0.79)) continue;
      for (const [x, y] of s.free) for (let a = x; a + need.w <= y + 0.01; a += Math.min(2.5, Math.max(0.5, y - x - need.w))) {
        const m = spot(s, a + need.w / 2, 0), d = far(m, mid), end = need.gate ? REACH[then]! - 8 - d : 0;
        // A corner is worth something to whoever sells, and the second smith goes where the first one is not.
        const other = plots.reduce((n, p) => (!size && p.kind === kind ? Math.min(n, far(p, m)) : n), 80), corner = Math.min(a - x, y - a - need.w) < 0.6 ? 2 : 0, left = Math.min(a - x || 9, y - a - need.w || 9), waste = size && left > 0.5 && left < 9 ? 9 : left < NARROW ? 4 : 0; // Beside ground that is kept there has to be room for a farm, or none at all.
        const score = rank * 14 + (need.gate ? Math.abs(end) * 0.8 : Math.abs(d - seat.near) * 0.5) + (80 - other) * 0.4 - corner + waste + rng() * 3 - (mark ? Math.min(60, straightAhead(ways.net.streets, spot(s, a + need.w / 2, need.d / 2), 110, (c) => net.edge(c) < -0.2 || inMarket(c))) * 1.4 : 0);
        if (score >= worst) continue;
        const q = fit(s, a, a + need.w, need.d - (o.most <= 4 ? 5 : 2), need.d + 3); if (!q) continue;
        // On the inside of a bend a plot gets narrower towards the back: it has to be wide enough where the back wall stands, or the house would reach into the neighbour's.
        const house = size ? { hx: need.w / 2 - 0.7, hz: need.d / 2 - 1.4 } : boxOf(kind!), k = Math.min(1, (house.hz * 2 + 1.4) / Math.max(1, far(mix(q[0], q[1], 0.5), mix(q[2], q[3], 0.5)))); if (Math.min(far(q[0], q[1]), far(mix(q[0], q[3], k), mix(q[1], q[2], k))) < house.hx * 2 - 0.3) continue;
        best = { s, a, q }; worst = score;
      }
    } }
    if (best) { const p = take(best.s, best.a, best.a + need.w, best.q, need.use ?? 'trade', kind); p.from = Math.max(p.from, since) as TownStage; if (kept) p.lot = kept; } else if (then <= o.stage && !spare) missing.push(kind!);
  }

  // ── And houses on what is left ──
  const lot = (s: Side, a: number, b: number): Plot | null => { for (const [u, v] of [[0, 0], [1.5, 0], [0, 1.5], [3, 0], [0, 3]] as const) if (b - a - u - v >= NARROW - 0.2) { const q = fit(s, a + u, b - v, SHALLOW); if (q) return take(s, a + u, b - v, q, 'house', null); } return null; };
  for (const s of sides) {
    const [lo, hi] = cloth.front[s.address];
    for (const [x, y] of [...s.free]) {
      yield;
      if (o.most <= 4) {
        // Farm beside farm, and then a piece that belongs to everybody. From where the green is outwards.
        let left = 2 + Math.floor(rng() * 3), at = x + rng() * 3;
        while (at < y - NARROW) { let w = lo + rng() * (hi - lo); if (y - at - w < NARROW * 0.6) w = Math.min(y - at, hi + 3); if (at + w > y + 0.01) break; lot(s, at, at + w); at += w + (rng() < 0.4 ? rng() * 1.4 : 0); if (--left === 0) { at += 5 + rng() * 8; left = 2 + Math.floor(rng() * 3); } }
        continue;
      }
      // Wall to wall. Every third or fourth has a passage beside it through which one gets to the yards, but not in a city, where one goes through the house; out in the lanes there is air between them.
      const loose = s.address === 'lane' && cloth !== CITY, cuts: number[] = []; let left = y - x, since = Math.floor(rng() * 3); while (left > 0) { const pass = !loose && cloth !== CITY && ++since > 2 + (cuts.length % 2), w = lo + rng() * (hi - lo) + (pass ? 1.75 : 0); if (pass) since = 0; cuts.push(w); left -= w; }
      // As many as there are, a little wider or narrower each, so that they end where the street does.
      const sum = cuts.reduce((a, b) => a + b, 0); let k = (y - x) / sum; if (k < 0.9 && cuts.length > 1) { cuts.pop(); k = (y - x) / cuts.reduce((a, b) => a + b, 0); }
      let at = x; for (const c of cuts) { const w = c * k; if (w >= NARROW - 0.2 && !(loose && rng() < 0.3)) lot(s, at, at + w); at += w; }
    }
  }
  // ── Nothing between two gardens belongs to nobody: whoever has room behind him takes it ──
  for (let round = 0; round < 14; round++) for (const p of plots) {
    if (p.id % 12 === 0) yield;
    if (o.most <= 4 ? p.kind === null && round < 2 : true) for (const [i, k] of round % 2 ? [[2, 3]] as const : [[2, 3], [1, 0]] as const) {
      const q = [...p.quad] as [Pt, Pt, Pt, Pt];
      if (i === 2) { const l = far(q[0], q[3]), m = far(q[1], q[2]); if (p.d > (p.kind === 'chapel' ? 26 : p.lot ? 24 : cloth.deep[p.address] - 1.4)) continue; q[2] = mix(q[1], q[2], (m + 1.4) / m); q[3] = mix(q[0], q[3], (l + 1.4) / l); } else {
        // At a corner or beside a gap also a step to the side, front and back alike.
        const side = round % 4 === 0 ? 1 : -1, w = far(q[0], q[1]), t = 1 + 0.8 / w; if (p.w > (p.kind || p.lot ? 20 : cloth.front[p.address][1] + (cloth === CITY ? 0 : 1))) continue;
        if (side > 0) { q[1] = mix(q[0], q[1], t); q[2] = mix(q[3], q[2], t); } else { q[0] = mix(q[1], q[0], t); q[3] = mix(q[2], q[3], t); }
      }
      if (!alone(p, q)) continue;
      (p as { quad: Quad }).quad = q; const m = mix(q[0], q[1], 0.5); p.x = m.x; p.z = m.z; p.w = far(q[0], q[1]); p.d = far(m, mix(q[2], q[3], 0.5));
      const xs = q.map((c) => c.x), zs = q.map((c) => c.z); grid.add(p, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)); void k;
    }
  }
  settle(plots, mid, cloth, grows ? net.streets : null);
  return { plots, missing };
}
const rank = (s: Street): number => (s.kind === 'main' ? 0 : s.kind === 'side' ? 1 : 2);

/** So many houses stand at each stage; the nearest to the market came first. Of narrow plots that will be a town, two or three make one farm (`undivided`). */
const HOUSES: readonly number[] = [0, 0, 0, 6, 17, 96, 210, 480];
/** What is narrower than this feeds no family: in a village it is somebody's garden, until a town house stands on it. */
export const THIN = 6.4;
/** So many farms make a hamlet, and so many a village, where a place grows (settlements/stages.ts counts on them). */
const FARMS: Readonly<Record<3 | 4, number>> = { 3: 8, 4: 24 };
function settle(plots: Plot[], mid: Pt, cloth: Cloth, grows: readonly Street[] | null): void {
  const way = (p: Plot): number => far(p, mid) + { market: 0, main: 4, side: 12, lane: 16 }[p.address] + (p.seed % 9);
  let stage = 3 as TownStage, n = 0; const list = plots.filter((q) => q.kind === null && q.lot === undefined).sort((a, b) => way(a) - way(b)), farms = new Set<Plot>();
  // Strips are counted as the farms they make for now: until there are enough, the next strip belongs to the village, too.
  if (grows) {
    const many = (): number => undivided([...farms]).filter((q) => q.w >= THIN).length, early = new Set<number>();
    const join = (at: 3 | 4): void => { for (const p of list) { if (farms.has(p) || (p.from > at && !early.has(p.street))) continue; if (way(p) > REACH[at]! + (at === 3 ? 44 : 34) || many() >= FARMS[at]) break; farms.add(p); p.from = at; n++; } };
    join(3);
    // Where one road has no room for six families, the first of them live along the other one already.
    if (many() < 6) { for (const s of grows) if (s.kind === 'main' && s.from === 4) { s.from = 3; early.add(s.id); } join(3); early.clear(); }
    join(4);
  }
  if (grows) stage = 5;
  for (const p of list) {
    if (farms.has(p)) continue;
    while (stage < 7 && (n >= (cloth !== LAND && stage < 5 ? HOUSES[stage]! * 2.4 : HOUSES[stage]!) || way(p) > REACH[stage]! + 26)) stage++;
    p.from = Math.max(p.from, stage) as TownStage; n++;
  }
}
/** Metres from one side of the plot to the other, so far behind its front. */
export const widthAt = (p: Plot, back: number): number => { const t = Math.min(1, back / p.d); return far(mix(p.quad[0], p.quad[3], t), mix(p.quad[1], p.quad[2], t)); };
export const boxOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => { const f = FOOTPRINTS[kind]; return f.k === 'none' ? { hx: 1, hz: 1 } : f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.hx * (f.k === 'box' ? s : 1), hz: f.hz }; };
export { from };
export type { Net };
