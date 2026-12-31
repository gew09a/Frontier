import { FRONT_ON } from '../outposts/switch.ts';
import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, contSites, contSlope } from '../../continent/index.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { beyondBox, sizeOf, touch, type Box } from '../../realm/boxes.ts';
import { depthAt } from '../../realm/ground.ts';
import { hashString, mulberry32 } from '../../rng.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { TRACE_M, bordersOf, type Stretch } from './borders.ts';
import { holds, outside, type Phases } from './whose.ts';

/**
 * Ours at a border: a post before the gate of a line of theirs. What stands where follows from who has which place, so the page knows it as well as the server.
 */
export type OurKind = 'line' | 'post';
export interface OurWork { readonly stretch: Stretch; readonly kind: OurKind; /** The place behind it. */ readonly of: NodeId }
export interface OurPost { readonly key: string; readonly x: number; readonly z: number; readonly yaw: number; readonly look: 'soldier' | 'folk_miner' | 'folk_carter' | 'folk_corporal'; readonly doing?: 'hammer' | 'chop' | 'sit' | 'warm'; readonly route?: readonly { readonly x: number; readonly z: number }[] }
export interface OurWorks { readonly structures: readonly Structure[]; readonly clears: readonly { x: number; z: number; r: number }[]; readonly posts: readonly OurPost[] }

/** All there are, as things stand. */
export function oursAt(plan: FrontPlan, of: Phases): OurWork[] {
  // Where the front moves (outposts/) nobody sits before a gate of theirs: there is none.
  if (FRONT_ON) return [];
  const out = outside(plan, of), home = homeOf(plan).id, mine = (id: NodeId): boolean => id === home || holds(of(id)), list: OurWork[] = [];
  for (const b of bordersOf(plan)) {
    const a = mine(b.a), z = mine(b.b); if (a === z) continue; const own = a ? b.a : b.b;
    // Behind the border sits a line of theirs: before its gate a post of ours. Where none of theirs is, nothing: a wall of our own half a kilometre out, with enemies on both sides of it, made no sense (30 December).
    if (out(b.a) !== out(b.b)) { const s = b.stretches.find((q) => q.road); if (s) list.push({ stretch: s, kind: 'post', of: own }); }
  }
  return list;
}
let land: unknown = null; const made = new Map<string, OurWorks>();
export function ourWorks(w: OurWork): OurWorks { if (land !== contSites()) { land = contSites(); made.clear(); } const key = `${w.stretch.id}:${w.of}:${w.kind}`; let o = made.get(key); if (!o) made.set(key, o = work(w)); return o; }

interface Pt { readonly x: number; readonly z: number }
/** So far on our side of their gate one is out of reach of whoever sits before it. */
const POST_M = 96;
function work({ stretch: s, kind, of }: OurWork): OurWorks {
  const rng = mulberry32(hashString(`ours ${s.id} ${of}`)), dice = (a: number, b: number): number => a + (b - a) * rng(), out = of === s.a ? -1 : 1, structures: Structure[] = [], solid: Box[] = [], clears: { x: number; z: number; r: number }[] = [], posts: OurPost[] = [], last = s.points.length - 1, g0 = s.gate < 0 ? last >> 1 : s.gate;
  const frame = (along: number): Pt & { fx: number; fz: number; shut: boolean; road: boolean } => { const i = Math.max(0, Math.min(last, Math.round(g0 - (along * out) / TRACE_M))), p = s.points[i]!; return { x: p.x, z: p.z, fx: p.nx * out, fz: p.nz * out, shut: p.shut, road: p.road }; };
  const at = (along: number, ahead: number): Pt & { yaw: number } => { const f = frame(along); return { x: f.x + f.fx * ahead, z: f.z + f.fz * ahead, yaw: atan2(f.fx, f.fz) }; };
  const cm = (v: number): number => Math.round(v * 100) / 100, set = (k: StructureKind, p: Pt, yaw: number, size = 1): void => { structures.push({ kind: k, x: cm(p.x), z: cm(p.z), yaw, s: size, seed: Math.floor(rng() * 1e9) }); solid.push({ x: p.x, z: p.z, yaw, ...sizeOf(k, size) }); };
  const put = (k: StructureKind, p: Pt, yaw: number, size = 1): boolean => { const b: Box = { x: p.x, z: p.z, yaw, ...sizeOf(k, size) }; if (depthAt(p.x, p.z) > 0.3 || contSlope(p.x, p.z, 2) > 0.6 || contRoadDistance(p.x, p.z) < Math.min(b.hx, b.hz) + 1.2 || solid.some((q) => touch(q, b, 0.3))) return false; set(k, p, yaw, size); return true; };
  const free = (p: Pt): boolean => depthAt(p.x, p.z) < 0.25 && contSlope(p.x, p.z, 2) < 0.7 && !solid.some((q) => beyondBox(q, p.x, p.z) < 0.7), man = (key: string, look: OurPost['look'], p: Pt, yaw: number, more: Partial<OurPost> = {}): void => { for (let i = 0; i < 24; i++) { const a = i * 2.399963, d = 3.4 * Math.sqrt(i / 24), q = { x: p.x + cos(a) * d, z: p.z + sin(a) * d }; if (free(q)) { posts.push({ key, look, x: cm(q.x), z: cm(q.z), yaw, ...more }); return; } } };
  const camp = (o: Pt & { yaw: number }, n: number): void => { set('campfire', o, 0); for (let i = 0; i < n; i++) { const a = o.yaw + 2 + i * 1.15; put('tent', { x: o.x + sin(a) * 6, z: o.z + cos(a) * 6 }, a + Math.PI); } put('banner', { x: o.x + sin(o.yaw + 0.8) * 4.4, z: o.z + cos(o.yaw + 0.8) * 4.4 }, o.yaw); put('crates', { x: o.x + sin(o.yaw - 1.5) * 5, z: o.z + cos(o.yaw - 1.5) * 5 }, o.yaw + 0.4); clears.push({ x: o.x, z: o.z, r: 11 }); };
  if (kind === 'post') {
    // Beside the road, looking at their gate over it.
    const c = [8, -8, 13, -13].map((a) => at(a, -POST_M)).find((p) => contRoadDistance(p.x, p.z) > 4 && free(p)) ?? at(9, -POST_M); camp(c, 3);
    for (const [a, d] of [[-6, 13], [6, 13.4], [13, 11], [-13, 11]] as const) put('barricade', { x: c.x + cos(c.yaw) * a + sin(c.yaw) * d, z: c.z - sin(c.yaw) * a + cos(c.yaw) * d }, c.yaw + a * 0.02);
    put('watchtower', { x: c.x - cos(c.yaw) * 9, z: c.z + sin(c.yaw) * 9 }, c.yaw); put('weapon_rack', { x: c.x + cos(c.yaw) * 5.4, z: c.z - sin(c.yaw) * 5.4 }, c.yaw - 1);
    for (const [i, [a, d]] of ([[-3, 9.6], [3.4, 9.8], [0, 10.6], [7, 8]] as const).entries()) man(`post.${i}`, 'soldier', { x: c.x + cos(c.yaw) * a + sin(c.yaw) * d, z: c.z - sin(c.yaw) * a + cos(c.yaw) * d }, c.yaw);
    man('post.fire', 'folk_corporal', { x: c.x + sin(c.yaw + 2.6) * 1.9, z: c.z + cos(c.yaw + 2.6) * 1.9 }, c.yaw + 2.6 + Math.PI, { doing: 'warm' }); return { structures, clears, posts };
  }
  // A palisade that is done beside the road and further out only begun: two lengths, a gap, a heap of timber.
  const from = -((out > 0 ? last - g0 : g0) * TRACE_M), to = (out > 0 ? g0 : last - g0) * TRACE_M; if (s.road) set('palisade_gate', at(0, 0), at(0, 0).yaw);
  for (const dir of [1, -1]) { let n = 0; for (let a = s.road ? 6 : 2.5; a < (dir > 0 ? to : -from) - 1; a += 4.9, n++) { const f = frame(a * dir), far = s.road ? a : a + 45; if (f.shut || depthAt(f.x, f.z) > 0.9) continue; const p0 = frame((a - 2.6) * dir), p1 = frame((a + 2.6) * dir), l = hypot(p1.x - p0.x, p1.z - p0.z) || 1, yaw = atan2((-(p1.z - p0.z) / l) * dir, ((p1.x - p0.x) / l) * dir) + 0; if (far < 26 || (far < 60 && n % 3 !== 2) || n % 4 === 0) set('palisade', f, yaw); else if (n % 3 === 1) put('log_pile', at(a * dir, -2.4), yaw + 0.3); } }
  for (let a = from; a <= to; a += 10) { const p = at(a, 2); if (!frame(a).shut) clears.push({ x: p.x, z: p.z, r: 8 }); }
  if (s.road) {
    camp(at(11, -15), 3); for (const k of [-1, 1]) put('watchtower', at(k * 10.5, -4), at(0, 0).yaw); for (const a of [-13, 13]) put('barricade', at(a, 9), at(a, 9).yaw + a * 0.015); put('cart', at(-9, -11), 1.1);
    for (const [i, [a, d]] of ([[-3.6, 3.4], [3.6, 3.4], [-5.5, -3], [5.5, -3]] as const).entries()) man(`line.${i}`, 'soldier', at(a, d), at(a, d).yaw);
    man('line.fire', 'folk_corporal', at(12.6, -13.6), at(0, 0).yaw + 2, { doing: 'warm' });
  } else { const r = [at(Math.max(from + 6, -30), -5), at(0, -6), at(Math.min(to - 6, 30), -5)].filter(free); if (r.length > 1) posts.push({ key: 'line.round', look: 'soldier', x: r[0]!.x, z: r[0]!.z, yaw: r[0]!.yaw, route: r }); }
  man('line.saw', 'folk_miner', at(s.road ? -20 : 8, -3.4), at(0, 0).yaw + dice(-0.4, 0.4), { doing: 'hammer' }); man('line.log', 'folk_carter', at(s.road ? -23 : 12, -5), at(0, 0).yaw + 1.6, { doing: 'chop' }); put('scaffold', at(s.road ? -26 : 5, -1.8), at(0, 0).yaw); put('log_pile', at(s.road ? -18.5 : 14, -6), 0.4);
  return { structures, clears, posts };
}
