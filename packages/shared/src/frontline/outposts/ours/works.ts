import { atan2, cos, hypot, sin } from '../../../exact.ts';
import { CELL_M } from '../../../continent/api.ts';
import { contHeight, contRoadDistance, contSites, contSlope } from '../../../continent/index.ts';
import type { Structure, StructureKind } from '../../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../../realm/boxes.ts';
import { depthAt } from '../../../realm/ground.ts';
import { hashString, mulberry32 } from '../../../rng.ts';
import { levelSeat } from '../../../sense/lean.ts';
import { frontCell } from '../../install.ts';
import type { Net, SiteId } from '../types.ts';
import { PACE_M, pathOf, type Pace } from './path.ts';
import { wallMen, wallPlan, type Spot, type WallId, type WallPlan } from './ring.ts';

/**
 * What stands along a stretch of our own line, and where who stands behind it. Whatever there was, dragged across and dug in: wagons on their side, baskets full of earth, felled trees with
 * their branches on, a bank with its ditch. Laid out once with everything it can ever have; how far they have got says what of that is there. The same on both sides of the wire.
 *
 *   them →   felled trees · stakes │ bank, wagons, baskets, logs, platforms │ the path along it · stores · fires and tents
 */
export interface WallItem { readonly it: Structure; /** There from this much of the building on, 0 to 1. */ readonly from: number; /** Still there when they have broken through: as it was, or as something else. */ readonly after?: StructureKind | true }
/** `of`: the outpost whose man he is. Every one of these belongs to one strong point (rules.ts), so everybody at the barricade does. */
export interface WallPost { readonly of: SiteId; readonly x: number; readonly z: number; readonly yaw: number; readonly doing: 'watch' | 'sit' | 'walk' | 'bow'; /** Which way is out, and how many metres behind the works he is. */ readonly out: number; readonly in: number; /** Metres above the ground, on a platform. */ readonly up?: number; readonly route?: readonly Spot[]; /** What he sits round. */ readonly fire?: Spot; /** What he looks after when he has nothing better to do: a piece of the line beside him. */ readonly mends?: Spot }
interface Round { readonly x: number; readonly z: number; readonly r: number }
export interface WallWorks { readonly plan: WallPlan; readonly items: readonly WallItem[]; /** The most needed first, for each of the outposts it hangs on. */ readonly posts: readonly WallPost[]; readonly clears: readonly Round[]; readonly yards: readonly (Round & { readonly grade: number })[]; readonly gates: readonly (Spot & { readonly yaw: number })[]; readonly mid: Round; readonly paces: readonly Pace[] }
/** The floor of a platform, above its own foot. */
export const DECK_M = 1.9;
/** And above the ground at its middle: it stands level, whatever the hill does. */
export const floorOf = (it: Pick<Structure, 'kind' | 'x' | 'z' | 'yaw' | 's'>, high: number): number => Math.round((levelSeat(it, contHeight).y - contHeight(it.x, it.z) + high) * 100) / 100;
/** And of a tower. */
export const TOWER_M = 4.6;
/** What one of them puts across, a few lengths of the same one after the other: `long` metres, there from `from` on. */
interface Sort { readonly kind: StructureKind; readonly long: number; readonly from: number; readonly often: number; readonly run: readonly [number, number]; /** On ground no steeper than this. */ readonly flat: number; readonly after: StructureKind | true }
const SORTS: readonly Sort[] = [
  { kind: 'ours_bank', long: 4.7, from: 0.45, often: 34, run: [2, 4], flat: 0.42, after: true }, { kind: 'ours_pale', long: 4.7, from: 0.6, often: 22, run: [2, 3], flat: 0.9, after: 'field_stumps' }, { kind: 'ours_baskets', long: 4.6, from: 0.55, often: 17, run: [1, 2], flat: 0.4, after: true },
  { kind: 'ours_wagon', long: 5, from: 0.2, often: 12, run: [1, 1], flat: 0.35, after: 'rubble' }, { kind: 'ours_stores', long: 4.4, from: 0.3, often: 8, run: [1, 1], flat: 0.35, after: 'rubble' }, { kind: 'ours_sacks', long: 4.6, from: 0.4, often: 11, run: [1, 2], flat: 0.5, after: true }, { kind: 'ours_abatis', long: 5.4, from: 0.08, often: 9, run: [1, 1], flat: 0.9, after: true },
];
const HALF_GATE = 5.2, PORT_M = 2.5, LANE = -4.4;

let land: unknown = null; const made = new Map<string, WallWorks | null>();
export function wallWorks(net: Net, site: (id: string) => number, id: WallId): WallWorks | null {
  if (land !== contSites()) { land = contSites(); made.clear(); } const key = `${net.key}:${id}`; let w = made.get(key); if (w !== undefined) return w; if (made.size > 160) made.delete(made.keys().next().value!);
  const p = wallPlan(net, site, id); made.set(key, w = p && work(p)); return w;
}
function work(plan: WallPlan): WallWorks {
  const paces = pathOf(plan), last = paces.length - 1, long = last * PACE_M, rng = mulberry32(hashString(`ours ${plan.id}`)), dice = (a: number, b: number): number => a + (b - a) * rng(), cm = (v: number): number => Math.round(v * 100) / 100;
  const items: WallItem[] = [], solid: Box[] = [], feet: Spot[] = [], posts: WallPost[] = [], clears: Round[] = [], yards: (Round & { grade: number })[] = [], gates: (Spot & { yaw: number })[] = [], c = paces[last >> 1]!, mid = { x: c.x, z: c.z, r: Math.max(...paces.map((q) => hypot(q.x - c.x, q.z - c.z))) + 26 };
  for (let i = Math.floor((mid.x - mid.r) / CELL_M); i <= Math.floor((mid.x + mid.r) / CELL_M); i++) for (let k = Math.floor((mid.z - mid.r) / CELL_M); k <= Math.floor((mid.z + mid.r) / CELL_M); k++) for (const q of frontCell(i, k).structures) solid.push({ x: q.x, z: q.z, yaw: q.yaw, ...sizeOf(q.kind, q.s) });
  const given = solid.length, pace = (a: number): Pace => paces[Math.max(0, Math.min(last, Math.round(a / PACE_M)))]!, at = (a: number, ahead: number): Spot & { yaw: number } => { const p = pace(a); return { x: p.x + p.nx * ahead, z: p.z + p.nz * ahead, yaw: atan2(p.nx, p.nz) }; };
  const set = (kind: StructureKind, p: Spot, yaw: number, from: number, size = 1, after?: StructureKind | true): void => { items.push({ it: { kind, x: cm(p.x), z: cm(p.z), yaw, s: size, seed: Math.floor(rng() * 1e9) }, from, ...(after ? { after } : {}) }); solid.push({ x: p.x, z: p.z, yaw, ...sizeOf(kind, size) }); };
  const put = (kind: StructureKind, p: Spot, yaw: number, from: number, size = 1, after?: StructureKind | true, steep = 0.6): boolean => { const b: Box = { x: p.x, z: p.z, yaw, ...sizeOf(kind, size) }; if (depthAt(p.x, p.z) > 0.3 || contSlope(p.x, p.z, 2) > steep || contRoadDistance(p.x, p.z) < Math.min(b.hx, b.hz) + 1.4 || solid.some((q) => touch(q, b, 0.2)) || feet.some((q) => beyondBox(b, q.x, q.z) < 0.6)) return false; set(kind, p, yaw, from, size, after); return true; };
  const free = (p: Spot, r = 0.55): boolean => depthAt(p.x, p.z) < 0.3 && contSlope(p.x, p.z, 2) < 0.75 && !solid.some((q) => beyondBox(q, p.x, p.z) < r);
  /** Beside an outpost its own camp stands behind the line. */
  const camp = (a: number, m: number): boolean => !(plan.open[0] && plan.open[1]) && plan.on.some((o) => (o.end ? long - a : a) < m);

  // ── Ways through: a gate where a road runs, and now and then a gap in which one length stands before the other ──
  const holes: { from: number; to: number }[] = [], ports: number[] = [];
  for (let i = 0; i <= last; i++) { if (paces[i]!.road >= -0.3) continue; let k = i, low = i; while (k < last && paces[k + 1]!.road < -0.3) if (paces[++k]!.road < paces[low]!.road) low = k; const a = low * PACE_M, half = Math.max(HALF_GATE, (k - i) / 2 + 2); if (!gates.length || a - holes.at(-1)!.to > 12) { const p = at(a, 0); gates.push({ x: cm(p.x), z: cm(p.z), yaw: p.yaw }); holes.push({ from: a - half, to: a + half }); } i = k; }
  const parts = Math.max(1, Math.round(long / 58)); for (let k = 0; k < parts; k++) { const a = (long * (k + 0.5)) / parts + dice(-6, 6); if (a < 9 || a > long - 9 || pace(a).shut || holes.some((h) => a > h.from - 14 && a < h.to + 14)) continue; ports.push(a); holes.push({ from: a - PORT_M / 2, to: a + PORT_M / 2 }); }
  holes.sort((p, q) => p.from - q.from);
  for (const g of gates) { set('ours_gate', g, g.yaw, 0.3, 1, 'rubble'); yards.push({ x: g.x, z: g.z, r: 8, grade: 0.36 }); }
  for (const a of ports) { const p = at(a + dice(-0.4, 0.4), 3.3); set(rng() < 0.5 ? 'ours_sacks' : 'ours_abatis', p, p.yaw + dice(-0.1, 0.1), 0.35, 1, true); }

  // ── The line itself, a few lengths of one sort and then of another ──
  let sort = SORTS[0]!, left = 0, was: Sort | null = null;
  const pick = (slope: number): Sort => { const l = SORTS.filter((s) => s !== was && s.flat >= slope), all = l.reduce((m, s) => m + s.often, 0); let r = rng() * all; for (const s of l) if ((r -= s.often) <= 0) return s; return SORTS[1]!; };
  for (let a = 0.4, n = 0; a < long - 1; n++) {
    const h = holes.find((q) => a + 1.2 > q.from && a < q.to); if (h) { a = h.to; continue; } const next = holes.find((q) => q.from > a), room = Math.min(long, next?.from ?? long) - a, slope = contSlope(pace(a + 2.3).x, pace(a + 2.3).z, 3);
    if (left <= 0 || slope > sort.flat) { was = sort; sort = pick(slope); left = Math.round(dice(sort.run[0], sort.run[1])); } left--;
    const l = Math.min(sort.long, Math.max(2, room)), p0 = pace(a), p1 = pace(a + l), m = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2 }, s = a + l / 2; a += l;
    if ([-0.42, 0, 0.42].every((k) => pace(s + k * l).shut) || depthAt(m.x, m.z) > 0.8) continue; const dx = p1.x - p0.x, dz = p1.z - p0.z, d = hypot(dx, dz) || 1, yaw = atan2(dz / d, -dx / d) + dice(-0.05, 0.05), out = dice(-0.2, 0.2);
    if (solid.slice(0, given).some((q) => beyondBox(q, m.x, m.z) < 0.4)) continue; set(sort.kind, { x: m.x + sin(yaw) * out, z: m.z + cos(yaw) * out }, yaw, sort.from + (n % 5) * 0.05, Math.min(1.04, (l + 0.25) / sort.long), n % 3 ? sort.after : 'rubble');
  }

  // ── Platforms for those who shoot, a step behind it: on both sides of a gate, and everywhere in sight of the next one ──
  const decks: { a: number; p: Spot & { yaw: number } }[] = [], deck = (a: number): void => { if (a < 5 || a > long - 5 || camp(a, 13) || pace(a).shut || decks.some((q) => Math.abs(q.a - a) < 13)) return; for (const back of [-2.9, -3.3]) { const p = at(a, back); if (put('ours_deck', p, p.yaw, 0.7, 1, 'rubble', 0.5)) { decks.push({ a, p }); return; } } };
  for (const g of holes) if (g.to - g.from > 5) { deck(g.from - 4); deck(g.to + 4); } for (let a = dice(7, 13); a < long; a += dice(19, 26)) deck(a);

  // ── Fires behind it, with tents: whoever is relieved sits there ──
  const fires: { p: Spot; seats: Spot[] }[] = [];
  for (let a = dice(26, 34); a < long - 18; a += dice(40, 50)) {
    if (camp(a, 27) || pace(a).shut) continue; const p = at(a, dice(-13.5, -11.5)); if (!free(p, 2.2) || contRoadDistance(p.x, p.z) < 5) continue; set('campfire', p, 0, 0.1); clears.push({ x: p.x, z: p.z, r: 10 }); yards.push({ x: p.x, z: p.z, r: 5.5, grade: 0.36 });
    const seats: Spot[] = []; for (let i = 0; i < 4; i++) { const b = p.yaw + 0.5 + i * 1.6, q = { x: p.x + sin(b) * 2.5, z: p.z + cos(b) * 2.5 }; if (free(q, 0.4)) { seats.push(q); feet.push(q); } } fires.push({ p, seats });
    for (const [b, d] of [[2.5, 6.6], [3.6, 7], [1.5, 7.2], [4.8, 7.4]] as const) put('ours_tent', { x: p.x + sin(p.yaw + b) * d, z: p.z + cos(p.yaw + b) * d }, p.yaw + b + Math.PI + dice(-0.25, 0.25), 0.3 + rng() * 0.3, dice(0.94, 1.06)); put(rng() < 0.5 ? 'crates' : 'barrels', { x: p.x + sin(p.yaw - 0.9) * 4.6, z: p.z + cos(p.yaw - 0.9) * 4.6 }, dice(0, 6), 0.3); put('log_pile', { x: p.x + sin(p.yaw + 0.8) * 5, z: p.z + cos(p.yaw + 0.8) * 5 }, p.yaw + dice(-0.5, 0.5), 0.2);
  }

  // ── Who stands there: spread out over all of it first, then closer and closer ──
  const taken: number[] = [], stand = (a: number, back = -1.75): Spot | null => { for (const [da, db] of [[0, 0], [0.9, 0], [-0.9, 0], [0, -0.7], [1.8, -0.5], [-1.8, -0.5], [2.8, 0], [-2.8, 0], [0, -1.6]] as const) { const p = at(a + da, back + db); if (!pace(a + da).shut && free(p) && contRoadDistance(p.x, p.z) > 0.6) return p; } return null; };
  const man = (of: SiteId, k: number, from: number, to: number): void => {
    // Halves of halves: whoever comes next stands where the largest gap is.
    let f = 0.5, v = 0; for (let q = k + 1; q > 0; q >>= 1, f /= 2) if (q & 1) v += f; const a = from + (to - from) * v, turn = k % 9, here = at(a, 0);
    if (turn === 4) { const r = [a - 19, a - 6, a + 7, a + 20].map((q) => (q < 3 || q > long - 3 || pace(q).shut ? null : at(q, LANE))).filter((q): q is Spot & { yaw: number } => q !== null && free(q)); if (r.length > 2) { posts.push({ of, x: cm(r[0]!.x), z: cm(r[0]!.z), yaw: here.yaw, out: here.yaw, in: -LANE, doing: 'walk', route: r.map((q) => ({ x: cm(q.x), z: cm(q.z) })) }); return; } }
    if (turn === 6) { const way = (q: { p: Spot }): number => hypot(q.p.x - here.x, q.p.z - here.z), near = fires.filter((q) => q.seats.length).sort((p, q) => way(p) - way(q))[0]; if (near && way(near) < 45) { const s = near.seats.shift()!; posts.push({ of, x: cm(s.x), z: cm(s.z), yaw: atan2(near.p.x - s.x, near.p.z - s.z), out: here.yaw, in: 13, doing: 'sit', fire: { x: cm(near.p.x), z: cm(near.p.z) } }); return; } }
    const d = decks.find((q) => Math.abs(q.a - a) < 9 && !taken.includes(q.a)); if (d) { taken.push(d.a); posts.push({ of, x: cm(d.p.x), z: cm(d.p.z), yaw: d.p.yaw, out: d.p.yaw, in: 2.9, doing: 'bow', up: floorOf({ kind: 'ours_deck', x: cm(d.p.x), z: cm(d.p.z), yaw: d.p.yaw, s: 1 }, DECK_M) }); return; }
    const p = stand(a) ?? stand(a + 4) ?? stand(a - 4) ?? stand(a, LANE); if (!p) return; feet.push(p); const m = at(a + 1.4, -0.4); posts.push({ of, x: cm(p.x), z: cm(p.z), yaw: here.yaw + dice(-0.3, 0.3), out: here.yaw, in: 1.75, doing: 'watch', mends: { x: cm(m.x), z: cm(m.z) } });
  };
  const men = wallMen(plan), cut = men.length > 1 ? long * (men[0]!.men / Math.max(1, men[0]!.men + men[1]!.men)) : long; for (const [i, m] of men.entries()) for (let k = 0; k < m.men; k++) man(m.id, k, i ? cut : 0, i || men.length < 2 ? long : cut);

  // ── What lies ready behind it, and what stands and lies in their way before it ──
  const READY: readonly StructureKind[] = ['barrels', 'log_pile', 'crates', 'weapon_rack', 'sack_heap', 'hand_cart', 'barrels', 'log_pile'];
  for (let a = dice(3, 8), n = Math.floor(rng() * 8); a < long; a += dice(8, 13), n++) { if (camp(a, 11)) continue; const p = at(a, dice(-3.4, -2.8)); if (!put(READY[n % READY.length]!, p, p.yaw + (n % 8 === 3 ? Math.PI : dice(-0.5, 0.5)), 0.25 + rng() * 0.4, dice(0.86, 1))) { const q = at(a + 1.5, dice(-7.6, -6.2)); put(READY[(n + 3) % READY.length]!, q, q.yaw + dice(-1, 1), 0.3 + rng() * 0.4); } }
  for (const g of gates) { const s = sin(g.yaw), k = cos(g.yaw), to = (right: number, ahead: number): Spot => ({ x: g.x + k * right + s * ahead, z: g.z - s * right + k * ahead }); for (const e of [-1, 1]) { put('ours_banner', to(e * 6.3, -1.8), g.yaw, 0.5, 1, 'field_stumps'); put('ours_spikes', to(e * 5.4, 7), g.yaw + e * 0.25, 0.15, 1, true); put('ours_spikes', to(e * 6.8, 11.5), g.yaw - e * 0.2, 0.2, 1, true); } }
  const open = (a: number, m: number): boolean => ports.some((p) => Math.abs(p - a) < m) || holes.some((h) => h.to - h.from > 5 && a > h.from && a < h.to);
  for (let a = 3 + dice(0, 3); a < long - 2; a += dice(5.1, 6.2)) { if (pace(a).shut || open(a, 3.8)) continue; const p = at(a, dice(5, 6.4)), r = rng(); if (r < 0.93) put(r < 0.5 ? 'field_stakes' : 'ours_spikes', p, p.yaw + dice(-0.16, 0.16), 0.06 + rng() * 0.2, 1, true, 0.7); }
  for (let a = dice(2, 8); a < long - 2; a += dice(6.2, 8.6)) { if (pace(a).shut || open(a, 4.5)) continue; const p = at(a, dice(10, 13.5)); put(rng() < 0.72 ? 'ours_abatis' : 'ours_spikes', p, p.yaw + dice(-0.4, 0.4), 0.02 + rng() * 0.16, dice(0.9, 1.05), true, 0.8); }
  for (let a = 0; a < long; a += dice(9, 17)) { const p = at(a, dice(17, 34)); if (contRoadDistance(p.x, p.z) > 2.4) put(rng() < 0.6 ? 'field_stumps' : 'felled', p, dice(0, 6), 0, dice(0.85, 1.15), true, 0.8); const q = at(a + 4, dice(-19, -8)); if (rng() < 0.4) put('field_stumps', q, dice(0, 6), 0, 1, true); }

  // ── The ground: a path trodden along behind it, and nothing left standing that anybody could hide behind ──
  for (let a = 1; a < long; a += 3.2) { const p = at(a, LANE + 0.4 * sin(a * 0.21)); if (!pace(a).shut && depthAt(p.x, p.z) < 0.2) yards.push({ x: p.x, z: p.z, r: 2.3 + 0.5 * sin(a * 0.37), grade: 0.35 }); } for (const a of ports) for (const m of [-1, 2, 5]) { const p = at(a + (m > 4 ? 3 : 0), m); yards.push({ x: p.x, z: p.z, r: 1.7, grade: 0.35 }); }
  for (let a = 0; a <= long; a += 8) { const b = at(a, -3), f = at(a + 3, 9), w = at(a, 22 + dice(-3, 4)); clears.push({ x: b.x, z: b.z, r: 7.5 }, { x: f.x, z: f.z, r: 9 }); if (rng() < 0.75) clears.push({ x: w.x, z: w.z, r: 8 }); }
  return { plan, items, posts, clears, yards, gates, mid, paces };
}

/** Of a stretch as it is known on both sides: in eighths of the whole; -1: broken through. */
export type WallLevel = number;
export const levelOf = (w: { readonly built: number; readonly ruin?: number }): WallLevel => (w.ruin !== undefined ? -1 : Math.floor(w.built * 8 + 1e-6));
export const wallStands = (w: WallWorks, level: WallLevel): Structure[] => w.items.flatMap(({ it, from, after }) => (level < 0 ? (after === undefined ? [] : [after === true ? it : { ...it, kind: after }]) : from <= level / 8 + 1e-6 ? [it] : []));
