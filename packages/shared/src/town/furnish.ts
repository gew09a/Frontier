import { STANDS } from '../sense/stand.ts';
import { cos, sin } from '../exact.ts';
import { FOOTPRINTS, type StructureKind } from '../frontier/layout.ts';
import { mulberry32, type Rng } from '../rng.ts';
import { LOW } from './kinds.ts';
import { ASIDE, richAt } from './landmarks.ts';
import { widthAt } from './plots.ts';
import { hypot, Grid, alongYaw, areaOf, clash, cornersOf, far, from, mix, seenFrom, within, type Pt, type Rect } from './shape.ts';
import type { Boundary, Door, Patch, Path, Placed, Plot, TownInput, TownLand } from './types.ts';
import type { TreeSpot } from './trees.ts';

/**
 * What stands on a plot, and it stands where the work is. On the land house, byre and dung heap are round a yard through which
 * everything goes, and behind it lies the croft in long strips. In town the house has its gable to the street because the
 * front is paid for by the foot; the carts go through a passage into the yard with the workshop, and the garden runs back to
 * the lane. Nobody has a lawn and nobody has a front garden: what does not feed somebody is trodden earth.
 */

export const halvesOf = (kind: StructureKind, s = 1): { hx: number; hz: number } => { const f = FOOTPRINTS[kind], low = LOW[kind]; if (low) return { hx: low[0] * s, hz: low[1] * s }; return f.k === 'none' ? { hx: 0.8, hz: 0.8 } : f.k === 'circle' ? { hx: f.r * s, hz: f.r * s } : { hx: f.k === 'box' ? f.hx * s : f.hx, hz: f.hz }; };

/** Everything that has been put up so far, and room for the next thing. */
export class Ground {
  readonly structures: Placed[] = []; readonly small: Placed[] = []; readonly trees: TreeSpot[] = []; readonly paths: Path[] = []; readonly patches: Patch[] = [];
  readonly doors = new Map<string, Door>();
  private readonly boxes = new Grid<{ q: readonly Pt[]; flat: boolean; x: number; z: number; r: number; seen: number }>(10); private asked = 0; private readonly kept = new Grid<{ x: number; z: number; r: number }>(10); private readonly counts = new Map<string, number>();
  readonly land: TownLand; /** Metres to the edge of the nearest street. */ readonly edge: (p: Pt) => number;
  /** False where somebody has levelled every yard by hand (vale/dress.ts). */
  private readonly wantsLevel: boolean;
  constructor(land: TownLand, edge: (p: Pt) => number = () => 9, wantsLevel = true) { this.land = land; this.edge = edge; this.wantsLevel = wantsLevel; }
  /** The same point, moved off the street if it is not so far from it. */
  private off(p: Pt, want: number): Pt { let { x, z } = p; for (let i = 0; i < 3; i++) { const e = this.edge({ x, z }); if (e >= want) break; const gx = this.edge({ x: x + 0.3, z }) - this.edge({ x: x - 0.3, z }), gz = this.edge({ x, z: z + 0.3 }) - this.edge({ x, z: z - 0.3 }), l = hypot(gx, gz); if (l < 0.01) break; x += (gx / l) * (want - e); z += (gz / l) * (want - e); } return { x, z }; }
  /** Nobody puts anything here: before a door, round a stone, where the dead wake up. */
  keep(x: number, z: number, r: number): void { this.kept.round({ x, z, r }, { x, z }, r + 1); }
  free(r: Rect, gap = 0.12, flat = false): boolean {
    // Nine looks round it, and whatever turns up in more than one of them is asked only once.
    const q = cornersOf(r, gap), me = ++this.asked, wide = hypot(r.hx + gap, r.hz + gap) + 0.001, c = cos(r.yaw), s = sin(r.yaw);
    const met = (x: number, z: number): boolean => { const l = this.boxes.at(x, z); for (let i = 0; i < l.length; i++) { const o = l[i]!; if (o.seen === me) continue; o.seen = me; if (flat && o.flat) continue; const dx = o.x - r.x, dz = o.z - r.z, t = o.r + wide; if (dx * dx + dz * dz <= t * t && clash(q, o.q, 0)) return true; } return false; };
    if (met(r.x, r.z) || met(q[0].x, q[0].z) || met(q[1].x, q[1].z) || met(q[2].x, q[2].z) || met(q[3].x, q[3].z) || met(r.x + c * r.hx, r.z - s * r.hx) || met(r.x - c * r.hx, r.z + s * r.hx) || met(r.x + s * r.hz, r.z + c * r.hz) || met(r.x - s * r.hz, r.z - c * r.hz)) return false;
    return flat || !this.shut(r);
  }
  private shut(r: Rect): boolean { for (const p of [r, ...cornersOf(r)]) for (const k of this.kept.at(p.x, p.z)) { const [u, v] = seenFrom(r, k); if (hypot(Math.max(0, Math.abs(u) - r.hx), Math.max(0, Math.abs(v) - r.hz)) < k.r) return true; } return false; }
  /** So much room round a point? */
  room(x: number, z: number, r: number): boolean { return this.free({ x, z, hx: r, hz: r, yaw: 0 }, 0); }
  block(r: Rect, flat = false): void { const q = cornersOf(r), xs = q.map((p) => p.x), zs = q.map((p) => p.z); this.boxes.add({ q, flat, x: r.x, z: r.z, r: hypot(r.hx, r.hz), seen: 0 }, Math.min(...xs) - 2.5, Math.min(...zs) - 2.5, Math.max(...xs) + 2.5, Math.max(...zs) + 2.5); }
  /** Puts it there, if there is room. `any`: whatever stands there. */
  put(kind: StructureKind, x: number, z: number, yaw: number, o: { s?: number; seed?: number; gap?: number; any?: boolean; /** Whatever small thing is in the way, but not another house. */ sure?: boolean; large?: boolean; more?: Partial<Placed> } = {}): Placed | null {
    const s = o.s ?? 1, box: Rect = { x, z, yaw, ...halvesOf(kind, s) }, flat = FOOTPRINTS[kind].k === 'none' && kind !== 'alley_arch';
    if (kind === 'garden_bush' && this.land.wet(x, z)) return null;
    // What stands level is not dug into a bank for want of a flatter spot: somebody puts it elsewhere.
    if (this.wantsLevel && !o.large && !o.any && !o.sure && STANDS[kind] === 'level') { const hs = cornersOf(box).map((c) => this.land.height(c.x, c.z)); if (Math.max(...hs) - Math.min(...hs) > 0.8) return null; }
    if (o.sure && this.structures.some((h) => h.plot !== undefined && far(h, box) < 24 && clash(cornersOf(box), cornersOf({ x: h.x, z: h.z, yaw: h.yaw, ...halvesOf(h.kind, h.s) }), -0.3))) return null;
    // What a plot is for may push small things aside, but not the people in the street.
    if (o.sure && cornersOf(box).some((p) => this.edge(p) < -0.42)) return null;
    if (!o.any && !o.sure && (!this.free(box, o.gap ?? 0.12, flat) || (!flat && cornersOf(box).some((p) => this.edge(p) < (o.s === undefined || o.gap === 0 ? -0.35 : -0.3))))) return null;
    const t: Placed = { kind, x, z, yaw, s, seed: o.seed ?? 0, ...o.more }; (o.large ? this.structures : this.small).push(t);
    if (FOOTPRINTS[kind].k !== 'gate') this.block(box, flat);
    return t;
  }
  tree(x: number, z: number, on: TreeSpot['on'], roll: number, r = 0.7): boolean { if (!this.room(x, z, r)) return false; this.trees.push({ x, z, on, roll }); this.block({ x, z, hx: 0.45, hz: 0.45, yaw: 0 }); return true; }
  door(kind: string, d: Door): string { const n = (this.counts.get(kind) ?? 0) + 1, name = n === 1 ? kind : `${kind}#${n}`; this.counts.set(kind, n); this.doors.set(name, d); this.keep(d.x, d.z, 0.6); return name; }
  /** Wall, hedge or hurdles from here to there, in pieces of about their usual length; `holes`: how much of it has fallen down. */
  run(kind: Boundary, a0: Pt, b0: Pt, seed: number, gap = 0.02, holes = 0): void {
    const thick = halvesOf(kind).hz + 0.06, a = this.off(a0, thick), b = this.off(b0, thick), l = far(a, b), f = FOOTPRINTS[kind], long = f.k === 'box' ? f.hx * 2 : 4, n = Math.max(1, Math.round(l / long)); if (l < 0.7) return;
    for (let i = 0; i < n; i++) { if (holes && ((Math.imul(seed + i * 7919, 2654435761) >>> 0) % 100) / 100 < holes) continue; const t = (i + 0.5) / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (this.edge({ x, z }) > -0.06 && this.free({ x, z, yaw: alongYaw(a, b), hx: l / n / 2 - 0.12, hz: 0.12 }, gap)) this.put(kind, x, z, alongYaw(a, b), { s: l / n / long, seed: seed + i * 7, any: true }); }
  }
}

/** Where the door of each kind of house is, by the look its seed gives it: metres to the right of its middle. */
const DOOR: Readonly<Partial<Record<StructureKind, readonly number[]>>> = { cottage: [-1.3, 1.4, -1.3], townhouse: [-0.95, 1.1, -0.95], fine_house: [-0.95, 1.05, -0.95], gable_house: [-1.45, 1.45], high_house: [-1.45, 1.45], longhouse: [0, 0], inn: [1.5], store: [2.5], armory: [1.1], watch_house: [1.1], lodge: [-0.9], stables: [-1.25], harbour_house: [-1.6], mage_tower: [-1.77], merchant_house: [-1.45, 1.45] };
export const doorAt = (kind: StructureKind, seed: number, s = 1): number => { const d = DOOR[kind]; return d ? d[seed % d.length]! * s : 0; };

export interface Stood { u: number; v: number; turn: number; hx: number; hz: number; /** The step before the door, and where it is on the plot. */ door: Pt; du: number; dv: number }
/** Puts a house on its plot, its middle `v` behind the front, turned by so much, and says where its door is. */
function stand(g: Ground, p: Plot, kind: StructureKind, u: number, v: number, turn: number, o: { s?: number; seed: number; gap?: number; name?: string; mute?: boolean; /** This is what the plot is for. */ sure?: boolean; more?: Partial<Placed> }): Stood | null {
  const s = o.s ?? 1, { hx, hz } = halvesOf(kind, s), c = { ...from(p, u, -v), yaw: p.yaw + turn }; { const q = cornersOf({ ...c, hx, hz }), hs = q.map((k) => g.land.height(k.x, k.z)); if (q.some((k) => g.land.wet(k.x, k.z)) || Math.max(...hs) - Math.min(...hs) > 5.2) return null; }
  const t = g.put(kind, c.x, c.z, c.yaw, { s, seed: o.seed, gap: o.gap ?? -0.12, large: true, sure: o.sure === true, more: { plot: p.id, ...o.more } }); if (!t) return null;
  const d = from(c, doorAt(kind, o.seed, s), hz + 1.05), [du, out] = seenFrom(p, d); if (!o.mute) { g.door(o.name ?? kind, { ...d, yaw: c.yaw }); g.keep(d.x, d.z, 1.05); }
  return { u, v, turn, hx, hz, door: d, du, dv: -out };
}
/** The old way: front along the street, so far behind it. */
const house = (g: Ground, p: Plot, kind: StructureKind, u: number, back: number, o: { s?: number; seed: number; sure?: boolean; more?: Partial<Placed> }): Stood | null => stand(g, p, kind, u, back + halvesOf(kind, o.s ?? 1).hz, 0, o);

export interface Setting { input: TownInput; stage: number }
export function furnish(g: Ground, p: Plot, { input: o }: Setting): void {
  const r = mulberry32(p.seed);
  if (p.state === 'works') { site(g, p, r); return; }
  if (p.kind) { trade(g, p, o, r); if (p.state === 'harmed') scaffold(g, p); } else if (p.lot !== undefined) common(g, p, o, r); else if (o.most >= 5 && !o.homes?.length && (p.address !== 'lane' || p.w < 9.4) && !(o.lots && o.stage <= 4)) burgage(g, p, o, r); else farmstead(g, p, o, r);
}
type At = (u: number, v: number) => Pt;
interface Yard { at: At; put(k: StructureKind, u: number, v: number, turn?: number, s?: number, gap?: number): boolean; /** Somewhere in there, where there is room. */ strew(k: StructureKind, box: readonly [u0: number, u1: number, v0: number, v1: number], turn?: number, s?: number): boolean; seed(): number }
function yardOf(g: Ground, p: Plot, r: Rng): Yard {
  const at: At = (u, v) => from(p, u, -v), seed = (): number => Math.floor(r() * 1e6), put: Yard['put'] = (k, u, v, turn = 0, s = 1, gap = 0.1) => { const b = at(u, v); return g.put(k, b.x, b.z, p.yaw + turn, { s, seed: seed(), gap }) !== null; };
  return { at, put, seed, strew(k, [u0, u1, v0, v1], turn, s = 1) { for (let i = 0; i < 9; i++) if (put(k, u0 + r() * (u1 - u0), v0 + r() * (v1 - v0), turn ?? r() * 6.28, s, 0.25)) return true; return false; } };
}

/** House, byre and barn round a yard, and everything through that yard: the cows, the hens, the dung, the children. Three ways to stand to the lane, never the same one twice running. */
function farmstead(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const y = yardOf(g, p, r), { at } = y, w = p.w, side = r() < 0.5 ? -1 : 1, large = w > 15.5 && r() < 0.42 && o.stage <= 4, own = o.homes?.length ? o.homes[(p.id * 5 + 1) % o.homes.length]! : null, kind: StructureKind = own && Math.min(halvesOf(own).hx, halvesOf(own).hz) * 2 + 1.4 < w ? own : large && !own ? 'longhouse' : 'cottage', { hx, hz } = halvesOf(kind), seed = y.seed(), way = p.id % 3, lean = (r() - 0.5) * 0.16; let h: Stood | null = null, end = 0, entry = 0, byre: [number, number, number] | null = null;
  if (way === 0) { h = stand(g, p, kind, side * (w / 2 - hz - 0.5), hx + 0.5 + r() * 1.3, -side * Math.PI / 2 + lean, { seed }); end = hx * 2 + 4.6; entry = -side * (hz + 0.2); byre = [-side * (w / 2 - 3.5), end - 1.7, lean * 0.7]; }
  else if (way === 1) { h = stand(g, p, kind, side * (w / 2 - hx - 0.7), hz + 0.25 + r() * 0.8, lean, { seed }); end = hz * 2 + 8.6; entry = -side * (w / 2 - Math.max(1.6, (w - hx * 2 - 0.7) / 2)); byre = [-side * (w / 2 - 2.5), hz * 2 + 4.4, side * Math.PI / 2 - lean]; }
  else { const v = Math.min(p.d - hz - 2, 7.6 + r() * 2.2 + hz); h = stand(g, p, kind, side * Math.min(1.6, w / 2 - hx - 1.2), v, side * (0.16 + r() * 0.2), { seed }); end = v + hz + 1.6; entry = side * (w / 2 - 3.2); byre = [-side * (w / 2 - 2.4), 3.9, side * Math.PI / 2 + lean]; }
  if (!h) h = stand(g, p, 'cottage', 0, 4 + r() * 2, lean, { seed }); if (!h) { green(g, p, o, r); return; }
  yardRound(g, p, o, r, y, h, Math.min(p.d - 1, Math.max(end, 9)), entry, byre, large, own !== null);
}
/** The same round a house that stands there already, wherever on its plot that is: `end` is where the yard stops and the garden begins, `entry` where one comes in from the lane. */
export function homestead(g: Ground, p: Plot, o: TownInput, h: Stood, end: number, entry: number, byre: [u: number, v: number, turn: number] | null = null): void { const r = mulberry32(p.seed); yardRound(g, p, o, r, yardOf(g, p, r), h, end, entry, byre, false, false); }

function yardRound(g: Ground, p: Plot, o: TownInput, r: Rng, y: Yard, h: Stood, end: number, entry: number, byre: [number, number, number] | null, large: boolean, foreign: boolean): void {
  const { at } = y, w = p.w, half = w / 2 - 0.2;
  g.patches.push({ ...at(0, end / 2 - 0.2), yaw: p.yaw, hx: half, hz: end / 2 + 0.3, of: 'mud' });
  // From the lane to the door nobody puts anything.
  for (const t of [0, 0.25, 0.5, 0.75]) { const c = at(entry + (h.du - entry) * t, h.dv * t); g.keep(c.x, c.z, 0.75); }
  const stock = byre && (!large || r() < 0.4) && w > 12 ? stand(g, p, foreign ? o.homes![(p.id * 3 + 2) % o.homes!.length]! : 'byre', byre[0], byre[1], byre[2], { seed: y.seed(), gap: 0.25, mute: true }) : null, box = [-half + 1.4, half - 1.4, 1.6, end - 1.2] as const, near = stock ? [Math.min(stock.du, stock.u) - 2, Math.max(stock.du, stock.u) + 2, Math.min(stock.dv, stock.v) - 2, stock.dv + 2.5] as const : box;
  // A few cabbages and something against coughs, right by the door.
  { const c = cos(h.turn), q = sin(h.turn), along = h.du < h.u + 0.01 ? 1 : -1; for (const k of [2.3, -2.4, 3.2]) { const u = h.du + c * k * along + q * -0.35, v = h.dv + q * k * along - c * -0.35; if (y.put('herb_patch', u, v, h.turn, 1, 0.05)) break; } }
  y.strew('dung_heap', near, undefined, 0.85 + r() * 0.3); y.strew('log_pile', box, h.turn + Math.PI / 2); if (r() < 0.62) y.strew(r() < 0.5 ? 'cart' : 'hand_cart', box); if (r() < 0.55) y.strew('haystack', box, 0, 0.72 + r() * 0.2); if (r() < 0.7) y.strew('hen_house', box); y.strew('chop_block', box); if (stock || r() < 0.4) y.strew('trough', near); if (r() < 0.5) y.strew('rain_barrel', box); if (r() < 0.35) y.strew('wash_line', box); if (r() < 0.3) y.strew('sack_heap', box);
  // Against the lane whatever keeps the pigs in, with a gap for the cart.
  const kindOf: Boundary = p.seed % 3 === 0 ? 'low_wall' : 'wattle'; g.run(kindOf, at(-w / 2 + 0.2, 0.35), at(entry - 1.5, 0.35), p.seed); g.run(kindOf, at(entry + 1.5, 0.35), at(w / 2 - 0.2, 0.35), p.seed + 3);
  const mu = (r() - 0.5) * w * 0.3; if (p.d - end > 7) { g.run('wattle', at(-w / 2 + 0.3, end), at(mu - 0.8, end), p.seed + 5); g.run('wattle', at(mu + 0.8, end), at(widthAt(p, end) / 2 - 0.3, end), p.seed + 6); }
  croft(g, p, end + 0.5, p.d - 0.6, mu, r, y, o.stage >= 5);
}

/** Long strips from the yard to the end of the plot, dug, planted, mown or eaten by something, and a path to walk on. */
function croft(g: Ground, p: Plot, since: number, end: number, way: number, r: Rng, y: Yard, town: boolean): void {
  const l = end - since, { at, put, seed } = y; if (l < 3) return;
  const half = Math.min(widthAt(p, since), widthAt(p, end)) / 2 - 0.45; if (half < 1.1) return;
  g.paths.push({ points: [at(way, since - 0.8), at(way * 0.7 + 0.3, since + l * 0.5), at(way, end - 0.3)], half: 0.34, laid: false }); g.block({ ...at(way, (since + end) / 2), yaw: p.yaw, hx: 0.36, hz: l / 2 }, true);
  const pool = town ? ['beds', 'orchard', 'beds', 'beans', 'beds', 'pigs'] : ['beds', 'orchard', 'corn', 'pigs', 'beds', 'beans', 'orchard', 'grass']; let k = Math.floor(r() * pool.length);
  for (const [a, b] of [[-half, way - 0.5], [way + 0.5, half]] as const) {
    if (b - a < 1.2) continue; const n = Math.max(1, Math.round((b - a) / 3.1)), sw = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const u = a + sw * (i + 0.5), use = pool[k++ % pool.length]!, soil = (from0: number, to: number): void => { const m = at(u, (from0 + to) / 2); g.patches.push({ ...m, yaw: p.yaw, hx: sw / 2 - 0.12, hz: (to - from0) / 2, of: 'soil' }); };
      // Not every strip is as long as the next: at its end it is meadow, or a tree has been left standing.
      const stop = end - (r() < 0.45 ? r() * l * 0.3 : 0);
      if (use === 'beds' || use === 'beans') { soil(since, stop); for (let v = since + 1.9; v < stop - 1.4; v += 3.85) put(use === 'beans' && r() < 0.8 ? 'bean_row' : 'veg_bed', u + (r() - 0.5) * 0.14, v, Math.PI / 2, Math.min(1.05, use === 'beans' ? 1.05 : 0.94 + r() * 0.1), 0); }
      else if (use === 'corn') { soil(since, stop); for (let v = since + 2; v < stop - 1.6; v += 3.95) put('corn', u, v, Math.PI / 2, 1, -0.2); }
      else if (use === 'orchard') { for (let v = since + 2.2 + r(); v < stop - 1; v += 4.4 + r() * 1.6) { const c = at(u + (r() - 0.5) * 0.8, v); g.tree(c.x, c.z, r() < 0.8 ? 'rows' : 'about', r(), 0.55); } if (r() < 0.6) put('skep', u, since + 1, Math.PI); if (r() < 0.3) put('apple_ladder', u + 0.6, since + 4.6, r() * 6); }
      else if (use === 'pigs') { const v = since + 2; if (sw > 2.6) put('pig_sty', u, v, Math.PI); else put('hen_house', u, v, Math.PI); g.patches.push({ ...at(u, since + 2.6), yaw: p.yaw, hx: sw / 2 - 0.1, hz: 2.6, of: 'mud' }); for (let q = since + 8; q < stop - 1; q += 6 + r() * 3) { const c = at(u, q); g.tree(c.x, c.z, 'rows', r(), 0.55); } }
      else for (let v = since + 3; v < stop - 1; v += 7 + r() * 5) put('haystack', u, v, 0, 0.62 + r() * 0.2);
      if (stop < end - 2.4) { const c = at(u, (stop + end) / 2 + 0.4); if (r() < 0.6) g.tree(c.x, c.z, 'about', r(), 0.7); else put(r() < 0.5 ? 'compost' : 'garden_bush', u, end - 1); }
    }
  }
}

/** Gable to the street, wall to wall, and behind it forty paces of somebody's life. */
function burgage(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const y = yardOf(g, p, r), { at, put } = y, w = p.w, tight = o.most >= 6, pass = w > (tight ? 6.95 : 6.55) ? Math.min(2.1, Math.max(1.45, w - 5.25)) : 0, side = r() < 0.5 ? -1 : 1, hw = w - pass - 0.05, back = 0.06 + r() * (tight ? 0.22 : p.address === 'market' ? 0.35 : 0.7), eaves = !tight && p.address === 'side' && hw > 5.7 && r() < 0.6, low = p.address === 'side' && r() < 0.3;
  // Whoever has money builds higher, and nobody builds what his neighbour has.
  // In a city he builds higher than everybody, and so does everybody: a town that has become one has torn down its houses, one at a time, and put three storeys where each of them was.
  const tall = o.stage >= 6 && mulberry32(p.seed + 77)() < ({ market: 0.92, main: 0.88, side: 0.66, lane: 0.4 })[p.address], kind: StructureKind = eaves ? 'cottage' : hw > 5 && r() < (p.address === 'market' ? 0.2 : 0.12) ? (r() < 0.5 ? 'fine_house' : 'townhouse') : 'gable_house', scale = (k: StructureKind): number => Math.max(0.9, Math.min(1.16, hw / (halvesOf(k).hx * 2))); let look = (p.id * 3 + (p.seed % 2)) % 8; if (look === 5 && p.address !== 'market') look = 6; if (low && look % 3 === 1) look = 3;
  const u = side * (pass / 2), seed = Math.floor(r() * 1e6) * 8 + look, rich = o.lots !== undefined && mulberry32(p.seed + 78)() < richAt(p, o, o.stage), h = (rich ? house(g, p, 'merchant_house', u, back, { s: scale('merchant_house'), seed: p.address === 'market' ? seed - (seed % 2) : seed }) : null) ?? (tall ? house(g, p, 'high_house', u, back, { s: scale('high_house'), seed }) : null) ?? house(g, p, kind, u, back, { s: scale(kind), seed }) ?? house(g, p, 'gable_house', u, back, { s: 0.9, seed: look }); if (!h) { green(g, p, o, r); return; }
  const rear = back + h.hz * 2, end = p.d - 0.45;
  if (pass) { const mu = -side * (w / 2 - pass / 2), a = at(mu, back + 0.6); g.put('alley_arch', a.x, a.z, p.yaw, { s: Math.max(0.74, pass / 2.4), seed: 3 * y.seed() + (r() < 0.5 ? 2 : 1), any: true }); g.paths.push({ points: [at(mu, -0.1), at(mu, rear + 1.5)], half: Math.min(0.85, pass / 2 - 0.12), laid: true }); g.block({ ...at(mu, rear / 2), yaw: p.yaw, hx: pass / 2 - 0.2, hz: rear / 2 }, true); }
  // By the door there is a bench, a barrel, somebody's work: the street belongs to those who live in it.
  if (r() < 0.4) put(r() < 0.5 ? 'rain_barrel' : 'sack_heap', h.du > h.u ? h.u - 1.7 : h.u + 1.7, -0.28, 0, 0.8, 0); 
  rearYard(g, p, r, y, rear, end);
}
/** Behind a house in a town: a yard with whatever the trade leaves lying about, and then the garden in strips. The same round a house that stands there already. */
export function townYard(g: Ground, p: Plot, rear: number): void { const r = mulberry32(p.seed); rearYard(g, p, r, yardOf(g, p, r), rear, p.d - 0.45); }
function rearYard(g: Ground, p: Plot, r: Rng, y: Yard, rear: number, end: number): void {
  const { at, put } = y, w = p.w, half = w / 2 - 0.2;
  if (end - rear < 2) return;
  const yard = Math.min(end, rear + (end - rear > 16 ? 8.6 : end - rear > 9 ? 6.2 : end - rear)), wing = yard - rear > 5.8 && w > 4.9;
  g.patches.push({ ...at(0, (rear + yard) / 2), yaw: p.yaw, hx: half, hz: (yard - rear) / 2 + 0.1, of: r() < 0.6 ? 'yard' : 'mud' });
  const ws = r() < 0.5 ? -1 : 1, box = [-half + 0.8, half - 0.8, rear + 0.9, yard - 0.7] as const;
  if (wing) { if (w > 6 && r() < 0.6) stand(g, p, 'byre', ws * (half - 1.95), rear + 3.5, -ws * Math.PI / 2, { s: 0.92, seed: y.seed(), gap: -0.05, mute: true }); else put('shed', ws * (half - 1.15), rear + 2 + r() * 2, -ws * Math.PI / 2); }
  const craft = (['sack_heap', 'barrels', 'anvil_block', 'crates', 'grind_stone', 'tool_rack', 'hand_cart'] as const)[p.seed % 7]!; y.strew(craft, box); y.strew('log_pile', box, r() < 0.5 ? 0 : Math.PI / 2); y.strew('rain_barrel', box); if (r() < 0.5) y.strew('hen_house', box); if (r() < 0.45) y.strew('dung_heap', box, 0, 0.62); if (r() < 0.45) y.strew('chop_block', box); if (r() < 0.35) y.strew('wash_line', box, 0);
  if (end - yard < 3) return;
  croft(g, p, yard + 0.4, end, half > 2.2 ? (r() - 0.5) * 0.6 : ws * (half - 0.4), r, y, true);
}

/** The wall between two neighbours: the one to the left and the back; the one to the right is the neighbour's, if there is one. */
export function fence(g: Ground, p: Plot, o: TownInput, since: number, right: boolean): void {
  if (p.kind === 'tithe_barn') return;
  const q = p.quad, town = o.most >= 5 && p.address !== 'lane', kinds: readonly Boundary[] = o.stage >= 6 && p.address === 'main' ? ['low_wall'] : town ? ['low_wall', 'wattle', 'wattle'] : ['hedge', 'wattle', 'hedge', 'low_wall'], kind = kinds[p.seed % kinds.length]!, cut = (a: Pt, b: Pt, u: number, v: number): [Pt, Pt] => [{ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }, { x: a.x + (b.x - a.x) * v, z: a.z + (b.z - a.z) * v }];
  const side = (a: Pt, b: Pt, seed: number): void => { const l = Math.min(1, since / p.d); if (town && p.d > 24) { const m = Math.min(1, l + 9 / p.d); g.run('low_wall', ...cut(a, b, l, m), seed, -0.1); g.run('wattle', ...cut(a, b, m, 1), seed + 1, -0.1, 0.34); } else g.run(kind, ...cut(a, b, l, 1), seed, -0.1, town ? 0.1 : 0.16); };
  side(q[0], q[3], p.seed + 11); if (right) side(q[1], q[2], p.seed + 13);
  // At the back a gate to the lane, or a gap where it is easier.
  g.run(town ? 'low_wall' : kind, ...cut(q[3], q[2], 0, 0.36), p.seed + 17, -0.1); g.run(town ? 'low_wall' : kind, ...cut(q[3], q[2], p.w > 8 ? 0.52 : 0.64, 1), p.seed + 18, -0.1);
}

/** Ground without a house: an orchard, or a piece of somebody's corn. */
export function green(g: Ground, p: Plot, o: TownInput, r: Rng = mulberry32(p.seed)): void {
  const y = yardOf(g, p, r), { at } = y, front: Boundary = o.stage >= 6 && p.address === 'main' ? 'low_wall' : p.seed % 2 ? 'wattle' : 'hedge'; g.run(front, at(-p.w / 2 + 0.2, 0.4), at(-0.9, 0.4), p.seed); g.run(front, at(0.9, 0.4), at(p.w / 2 - 0.2, 0.4), p.seed + 1); croft(g, p, 1.4, p.d - 0.5, 0, r, y, o.most >= 5);
}

/** Ground that waits for its building belongs to everybody until then: hay is made there, somebody's goat is tied up, and in a city there is a garden with a bench. */
function common(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const y = yardOf(g, p, r), { at } = y; if (o.stage >= 5) g.patches.push({ ...at(0, p.d / 2), yaw: p.yaw, hx: p.w / 2 - 0.8, hz: p.d / 2 - 0.8, of: 'lawn' });
  green(g, p, o, r); if (o.stage >= 5) { y.put('stone_bench', -1.6, 1.6); g.tree(at(p.w * 0.25, p.d * 0.6).x, at(p.w * 0.25, p.d * 0.6).z, 'about', r(), 1); } else y.strew('haystack', [-p.w / 2 + 2, p.w / 2 - 2, 4, p.d - 2]);
}
/** They are at it: posts and beams, and what they are made of. */
function site(g: Ground, p: Plot, r: Rng): void {
  const y = yardOf(g, p, r), m = y.at(0, p.d * 0.45); g.patches.push({ ...m, yaw: p.yaw, hx: p.w / 2 - 0.5, hz: p.d * 0.45, of: 'mud' }); g.put('worksite', m.x, m.z, p.yaw, { large: true, any: true, more: { plot: p.id }, seed: p.seed });
  for (const k of ['log_pile', 'crates', 'sack_heap', 'hand_cart', 'barrels'] as const) y.strew(k, [-p.w / 2 + 1.2, p.w / 2 - 1.2, 1, p.d - 1.5]);
}
function scaffold(g: Ground, p: Plot): void { const q = from(p, p.w / 2 - 0.9, -p.d * 0.35); g.put('scaffold', q.x, q.z, p.yaw + Math.PI / 2, { large: true, any: true }); }

/** A trade needs its house, and beside or behind it a yard with what the trade is done with. */
function trade(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  if (p.kind === 'tithe_barn') { manor(g, p, o, r); return; }
  if (p.kind === 'tree_ring') { corner(g, p, r); return; }
  const kind = p.kind!, { hx, hz } = halvesOf(kind), at = (u: number, v: number): Pt => from(p, u, -v), yaw = p.yaw, seed = (): number => Math.floor(r() * 1e6), side = p.seed % 2 ? 1 : -1, spare = Math.max(0, p.w / 2 - hx - 0.25);
  const land = o.most <= 4, home = p.use === 'house', free = kind === 'chapel' ? 0 : home || kind === 'stables' || kind === 'smithy' || kind === 'inn' ? side * spare : 0, /* The steward's ground may be shallow: nothing stands further back than it reaches. */ room = p.lot === undefined ? 99 : Math.max(0.12, p.d - hz * 2 - 0.2), deep = Math.min(room, kind === 'chapel' ? 4.4 : kind === 'minster' ? Math.max(0.5, Math.min(3, p.d - hz * 2 - 0.5)) : kind === 'great_tower' ? 0.25 : land ? 1.2 + r() * 1.6 : 0.12 + r() * 0.5), look = seed(), more = { seed: look, sure: true, more: home ? {} : { open: true as const } }, h = kind === 'minster' ? ASIDE.reduce<Stood | null>((any, u) => [0, -1.2, -2.5].reduce<Stood | null>((got, back) => got ?? house(g, p, kind, u, Math.max(0.5, deep + back), more), any), null)
    : [0, 1.4, 2.8, -1, 4.2].reduce<Stood | null>((got, back) => got ?? house(g, p, kind, back < 0 ? 0 : free, Math.min(room, deep + Math.max(0, back)), more), null);
  if (!h) { green(g, p, o, r); return; }
  if (kind === 'inn') { const b = at(h.du + 1.7, land ? 0.7 : -0.25); g.put('ale_pole', b.x, b.z, p.yaw, { seed: 1, gap: 0 }); }
  if (land) for (let i = 0; i < 9; i++) { const q = seenFrom(p, mix(mix(p.quad[0], p.quad[1], 0.06 + r() * 0.88), mix(p.quad[3], p.quad[2], 0.06 + r() * 0.88), 0.55 + r() * 0.4)), b = at(q[0], -q[1]); if (r() < 0.45) g.tree(b.x, b.z, 'about', r(), 1); else g.put('garden_bush', b.x, b.z, r() * 6, { seed: seed(), gap: 0.2 }); }
  const gate = seenFrom(p, h.door)[0], put = (k: StructureKind, u: number, v: number, turn = 0, s = 1): boolean => { const b = at(u, v); return g.put(k, b.x, b.z, yaw + turn, { s, seed: seed(), gap: 0.08 }) !== null; };
  g.paths.push({ points: [at(gate, -0.2), at(gate, deep)], half: kind === 'guildhall' || kind === 'chapel' ? 1.3 : 0.9, laid: true });
  const gap = p.w / 2 - hx - 0.25 + spare, mu = free - side * (hx + gap / 2), b0 = deep + hz * 2;
  /** The yard beside the house: from its wall to the neighbour, trodden, with a gate to the street if it is wide enough. */
  const yard = (of: Patch['of'] = 'yard'): void => { if (gap < 2) return; const m = at(mu, p.d / 2); g.patches.push({ ...m, yaw, hx: gap / 2 - 0.1, hz: p.d / 2 - 0.3, of }); if (gap > 3.2) { const q = at(mu, 0.5); if (!land) g.put('yard_gate', q.x, q.z, yaw, { any: true, seed: seed() }); for (const s of [-1, 1]) g.run(land ? 'wattle' : 'low_wall', at(mu + s * 1.45, 0.5), at(mu + s * (gap / 2), 0.5), p.seed); g.keep(q.x, q.z, 0.9); g.paths.push({ points: [at(mu, -0.1), at(mu, 3)], half: 1.1, laid: true }); } };
  const last = (): void => { const m = at(0, (b0 + p.d) / 2); if (p.d - b0 > 1) g.patches.push({ ...m, yaw, hx: widthAt(p, b0) / 2 - 0.3, hz: (p.d - b0) / 2 - 0.2, of: land ? 'mud' : 'yard' }); if (p.d - b0 > 13) croft(g, p, b0 + 8.5, p.d - 0.5, 0.2, r, yardOf(g, p, r), !land); };
  switch (kind) {
    case 'smithy': yard('gravel'); last(); put('anvil_block', mu, 2.6); put('grind_stone', mu + side * 0.6, 4.6, 0.5); put('rain_barrel', free - side * (hx + 0.5), 3.4); put('coal_sacks', mu, b0 + 1.3); put('cart', free, b0 + 2.4, 1.4); put('log_pile', -mu * 0.7, b0 + 1); put('tool_rack', free + side * 1.4, b0 + 0.45, Math.PI); break;
    case 'stables': { yard('gravel'); const v1 = p.d - 0.6; g.patches.push({ ...at(0, (b0 + v1) / 2), yaw, hx: p.w / 2 - 0.4, hz: (v1 - b0) / 2, of: 'soil' }); g.run('fence', at(-p.w / 2 + 0.3, b0 + 0.6), at(p.w / 2 - 0.3, b0 + 0.6), p.seed + 5); put('trough', mu, 3.2, Math.PI / 2); put('haystack', mu, 6.2, 0, 0.8); put('horse_line', 0, (b0 + v1) / 2 + 0.6); put('trough', -mu * 0.8, b0 + 2); put('cart', mu, 9.4, 0.2); break; }
    case 'inn': { yard(); last(); put('barrels', free - side * (hx + 0.9), 2.4); put('cart', mu, b0 + 1.2, 0.3); put('barrels', free, b0 + 1); put('crates', free + side * 2.4, b0 + 1); put('log_pile', free - side * 2.6, b0 + 0.95); put('wash_line', 0, p.d - 1.5); break; }
    case 'chapel': case 'minster': churchyard(g, p, o, h, r); return;
    case 'great_tower': g.patches.push({ ...at(0, p.d / 2), yaw, hx: p.w / 2 - 0.2, hz: p.d / 2 - 0.1, of: 'yard' }); for (const s of [-1, 1]) { const b = at(s * (hx + 0.75), 0.9); g.put('lamp_post', b.x, b.z, yaw, { large: true, gap: 0.05 }); } put('stone_bench', hx + 1.1, p.d * 0.5, -Math.PI / 2); return;
    case 'guildhall': last(); for (const s of [-1, 1]) { const b = at(s * (hx + 0.7), b0 - 1); g.put('rain_barrel', b.x, b.z, yaw); } g.tree(at(0, p.d - 2).x, at(0, p.d - 2).z, 'about', r(), 0.9); break;
    case 'store': case 'storehouse': case 'warehouse': case 'harbour_house': last(); put('crates', -hx + 0.7, b0 + 1.1); put('barrels', hx - 0.8, b0 + 1); put('hand_cart', 0, b0 + 1.4, 0.3); put('sack_heap', 1.6, b0 + 1.2); put('crates', hx - 1.4, p.d - 1.6); break;
    case 'armory': { last(); const v = p.d - 1.4; put('training_dummy', -1.8, v); put('training_dummy', 0, v + 0.2); put('archery_butt', 2.2, v); put('weapon_rack', -hx + 1.2, b0 + 0.6, Math.PI); break; }
    case 'mage_tower': last(); put('stone_bench', -2.6, 0.7); g.tree(at(-p.w / 2 + 1.6, p.d - 1.8).x, at(-p.w / 2 + 1.6, p.d - 1.8).z, 'about', r(), 0.7); break;
    case 'watch_house': last(); put('weapon_rack', 0, b0 + 0.7, Math.PI); put('barrels', hx - 0.8, b0 + 0.9); break;
    case 'barn': last(); put('haystack', hx + 1.4, p.d * 0.5); put('hand_cart', -hx - 0.9, p.d * 0.5); break;
    default: last();
  }
}
/** The dead lie round the chapel, with a wall about them and yews, and a path between the rows. */
function churchyard(g: Ground, p: Plot, o: TownInput, h: Stood, r: Rng): void {
  const at = (u: number, v: number): Pt => from(p, u, -v), yaw = p.yaw; g.patches.push({ ...at(0, p.d / 2), yaw, hx: p.w / 2 - 0.3, hz: p.d / 2 - 0.3, of: 'lawn' }); for (const v of [-0.4, 1.2, 2.4, 3.6]) g.keep(at(0, v).x, at(0, v).z, 0.95); void o;
  // A gap wide enough for six men and what they carry.
  for (const k of [-1, 1]) { const b = at(k * 1.35, 0.3); g.put('gate_post', b.x, b.z, yaw, { any: true, seed: p.seed }); g.run('low_wall', at(k * 1.7, 0.3), at(k * (p.w / 2 - 0.1), 0.3), p.seed + k); }
  const q = p.quad; g.run('low_wall', q[0], q[3], p.seed + 21, -0.1); g.run('low_wall', q[1], q[2], p.seed + 22, -0.1); g.run('low_wall', q[3], q[2], p.seed + 23, -0.1);
  for (const s of [-1, 1]) { g.paths.push({ points: [at(0, 1.6), at(h.u + s * (h.hx + 1), 2.2), at(h.u + s * (h.hx + 1), p.d - 1.6)], half: 0.5, laid: false }); g.block({ ...at(h.u + s * (h.hx + 1), p.d / 2), yaw, hx: 0.45, hz: p.d / 2 - 2 }, true); for (let v = 4.4; v < p.d - 1.4; v += 2.5) for (let u = h.hx + 2.4; u < p.w / 2 - 0.6; u += 1.7) { const b = at(s * u + (r() - 0.5) * 0.3, v + (r() - 0.5) * 0.3); if (r() < 0.86) g.put('gravestone', b.x, b.z, yaw + (r() - 0.5) * 0.24, { seed: Math.floor(r() * 1e6), gap: 0.05 }); } }
  for (const [u, v] of [[-p.w / 2 + 1.6, 1.8], [p.w / 2 - 1.6, 1.8], [-p.w / 2 + 1.7, p.d - 1.7]] as const) { const b = at(u, v); g.tree(b.x, b.z, 'about', r(), 0.7); }
  const b = at(h.u + h.hx + 1.2, p.d - 1.4), c = at(h.u - h.hx - 1, 3.6); g.put('stone_bench', b.x, b.z, yaw + Math.PI, { any: false }); g.put('grave_light', c.x, c.z, yaw);
}

/** Every quarter of a city has its own small square, where a house has never been built again after the fire: a tree, a pump, a bench, and somebody who sells something. */
function corner(g: Ground, p: Plot, r: Rng): void {
  const y = yardOf(g, p, r), { at, put } = y, c = at(0, p.d * 0.56); g.patches.push({ ...at(0, p.d / 2), yaw: p.yaw, hx: p.w / 2 - 0.15, hz: p.d / 2, of: 'yard' });
  g.put('tree_ring', c.x, c.z, p.yaw, { any: true, seed: p.seed }); g.trees.push({ ...c, on: 'square', roll: 0.5 }); const d = at(0, 1.5); g.door('quarter', { ...d, yaw: p.yaw }); g.keep(d.x, d.z, 1.5);
  put('pump', -p.w / 2 + 1.6, 2.4); put('stone_bench', p.w / 2 - 1.4, p.d * 0.55, -Math.PI / 2); put('stone_bench', 0, p.d - 0.8); put('barrels', -p.w / 2 + 1.4, p.d - 1.6); const l = at(p.w / 2 - 0.9, 0.8); g.put('lamp_post', l.x, l.z, p.yaw, { large: true, gap: 0.05 });
}
/** The lord's own farm: a hall, a barn for the tenth of everything, doves that eat everybody's corn, and a wall round it. */
function manor(g: Ground, p: Plot, o: TownInput, r: Rng): void {
  const y = yardOf(g, p, r), { at, put } = y, w = p.w, side = r() < 0.5 ? -1 : 1, q = p.quad, b = stand(g, p, 'tithe_barn', side * (w / 2 - 5.2), Math.min(p.d - 8, 11), -side * Math.PI / 2, { seed: 1, gap: 0.1 }), h = stand(g, p, 'longhouse', -side * Math.max(0, w / 2 - 6.6), Math.min(p.d - 5, 15.5), side * 0.05, { seed: y.seed(), gap: 0.2 });
  if (!b && !h) { green(g, p, o, r); return; }
  g.patches.push({ ...at(0, 10), yaw: p.yaw, hx: w / 2 - 0.6, hz: 9.6, of: 'mud' }); const e = -side * (w * 0.16);
  g.run('low_wall', at(-w / 2 + 0.1, 0.4), at(e - 1.7, 0.4), p.seed); g.run('low_wall', at(e + 1.7, 0.4), at(w / 2 - 0.1, 0.4), p.seed + 1); for (const s of [-1, 1]) put('gate_post', e + s * 1.75, 0.4, 0, 1, -0.2);
  g.run('low_wall', q[0], q[3], p.seed + 21, -0.1); g.run('low_wall', q[1], q[2], p.seed + 22, -0.1); g.run('low_wall', q[3], q[2], p.seed + 23, -0.1); g.keep(at(e, 2).x, at(e, 2).z, 1.6); g.keep(at(e, 5.5).x, at(e, 5.5).z, 1.4);
  put('dovecote', -side * (w / 2 - 3), 4.4, 0, 1.25); const box = [-w / 2 + 2, w / 2 - 2, 3, 19] as const; y.strew('cart', box); y.strew('haystack', box); y.strew('haystack', box, 0, 0.8); y.strew('dung_heap', box); y.strew('trough', box); y.strew('log_pile', box); y.strew('sack_heap', box); y.strew('barrels', box); croft(g, p, 21, p.d - 0.6, 0, r, y, false);
}

/** Ground on which nobody has put enough: what comes up by itself, and nobody minds. */
export function overgrown(g: Ground, p: Plot, r: Rng): void {
  const here = (l: readonly Placed[]): number => { let n = 0; for (const s of l) if (Math.abs(s.x - p.x) < 45 && Math.abs(s.z - p.z) < 45 && far(s, p) < 45 && within(p.quad, s.x, s.z)) n++; return n; }, has = here(g.structures) + here(g.small) + g.trees.filter((t) => within(p.quad, t.x, t.z)).length; let more = Math.ceil(areaOf(p.quad) / 60) - has;
  for (let i = 0; i < 24 && more > 0; i++) { const u = 0.08 + r() * 0.84, v = 0.12 + r() * 0.8, q = mix(mix(p.quad[0], p.quad[1], u), mix(p.quad[3], p.quad[2], u), v); if (r() < 0.35 ? g.tree(q.x, q.z, 'about', r(), 1) : g.put('garden_bush', q.x, q.z, r() * 6, { seed: Math.floor(r() * 1e6), gap: 0.15 })) more--; }
  // Where the house has left no more than a strip behind it, a barrel against the wall.
  for (let i = 0; i < 40 && more > 0; i++) { const q = mix(mix(p.quad[0], p.quad[1], 0.04 + r() * 0.92), mix(p.quad[3], p.quad[2], 0.04 + r() * 0.92), i % 3 ? 0.84 + r() * 0.14 : r()); if (g.put(i % 2 ? 'rain_barrel' : 'garden_bush', q.x, q.z, r() * 6, { s: i % 2 ? 1 : 0.6, seed: Math.floor(r() * 1e6), gap: 0.02 })) more--; }
}
