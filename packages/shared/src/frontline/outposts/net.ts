import { hypot } from '../../exact.ts';
import { contRoadDistance, contRoads, contSites } from '../../continent/index.ts';
import { hashString } from '../../rng.ts';
import { onCoast } from '../near/here.ts';
import { homeOf, roomOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { cellOf, FIELD_M, fieldOf, lieAt, stepCost, xOf, zOf, type Field } from './field.ts';
import { keysOf } from './mesh/keys.ts';
import { outpostsOf } from './sites.ts';
import { NET } from './tuning.ts';
import type { Link, LinkEnd, LinkId, Net, OutpostDef, OutpostId, Site, SiteId } from './types.ts';

/** The net: the places and the outposts, whose ground is whose on foot, and who is whose neighbour. Worked out once from the land, the same on both sides of the wire. */
let land: unknown = null; const known = new WeakMap<FrontPlan, Net>();
export function netOf(plan: FrontPlan): Net {
  if (land !== contSites()) land = contSites(); else { const g = known.get(plan); if (g) return g; }
  const f = fieldOf(plan), g = onCoast(() => work(plan, f)); known.set(plan, g); return g;
}
/** Somebody else has worked it out (wire.ts): this one, as long as the land is that one. */
export function giveNet(plan: FrontPlan, of: unknown, net: Net): void { land = of; known.set(plan, net); }
export const hasNet = (plan: FrontPlan): boolean => land === contSites() && known.has(plan);
/** A pond or a rock no larger than this many squares belongs to whoever has the ground round it. */
const SMALL = 40;
function work(plan: FrontPlan, f: Field): Net {
  const posts = outpostsOf(plan, f), sites: Site[] = [...plan.nodes.map((d): Site => ({ id: d.id, x: d.x, z: d.z, room: roomOf(d), post: null })), ...posts.map((p): Site => ({ id: p.id, x: p.x, z: p.z, room: 0, post: p }))];
  const { n } = f, N = n * n, owner = new Int16Array(N).fill(-1), back = new Int32Array(N).fill(-1), far = new Float32Array(N).fill(Infinity), heap = heapOf(far, N);
  sites.forEach((s, k) => { const i = cellOf(f, s.x, s.z); if (i < 0 || owner[i]! >= 0) return; far[i] = -s.room; owner[i] = k; heap.put(i); });
  for (let i = heap.take(); i >= 0; i = heap.take()) {
    const c = i % n, r = (i - c) / n; if (f.cost[i] === 0 && back[i]! >= 0) continue;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if ((!dr && !dc) || c + dc < 0 || c + dc >= n || r + dr < 0 || r + dr >= n) continue; const j = i + dr * n + dc; if (f.cost[j] === 0) continue; const e = far[i]! + stepCost(f, i, j); if (e < far[j]! - 1e-3) { far[j] = e; owner[j] = owner[i]!; back[j] = i; heap.put(j); } }
  }
  fillSmall(f, owner);
  // Neighbours: where the ground of two meets, and what the shortest way over that border costs; and where it stops meeting.
  const pairs = new Map<number, { m: number; at: [number, number]; ends: Map<number, { x: number; z: number; n: number }> }>(), of = (a: number, b: number): { m: number; at: [number, number]; ends: Map<number, { x: number; z: number; n: number }> } => { const k = Math.min(a, b) * 4096 + Math.max(a, b); let p = pairs.get(k); if (!p) pairs.set(k, p = { m: Infinity, at: [-1, -1], ends: new Map() }); return p; };
  for (let r = 1; r < n - 1; r++) for (let c = 1; c < n - 1; c++) {
    const i = r * n + c, o = owner[i]!;
    for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [-1, 1]] as const) { const j = i + dr * n + dc, q = owner[j]!; if (o < 0 || q < 0 || q === o) continue; const p = of(o, q); if (f.cost[i] === 0 || f.cost[j] === 0) continue; const m = far[i]! + far[j]! + stepCost(f, i, j); if (m < p.m) { p.m = m; p.at = o < q ? [i, j] : [j, i]; } }
    const four = [o, owner[i + 1]!, owner[i + n]!, owner[i + n + 1]!], who = [...new Set(four)]; if (who.length < 3) continue;
    const x = xOf(f, i) + FIELD_M / 2, z = zOf(f, i) + FIELD_M / 2;
    for (const a of who) for (const b of who) if (a >= 0 && b > a) for (const e of who) if (e !== a && e !== b) { const { ends } = of(a, b), q = ends.get(e); if (q) { q.x += x; q.z += z; q.n++; } else ends.set(e, { x, z, n: 1 }); }
  }
  // Whoever is near enough on foot; and where nobody is, still the nearest one there is, so that nobody sits alone.
  const links: Link[] = [], mine: number[][] = sites.map(() => []), root = sites.map((_, i) => i), top = (i: number): number => { let k = i; while (root[k] !== k) k = root[k] = root[root[k]!]!; return k; };
  for (const [k, p] of [...pairs].sort((a, b) => a[1].m - b[1].m || a[0] - b[0])) {
    const a = Math.floor(k / 4096), b = k % 4096, room = sites[a]!.room + sites[b]!.room; if (p.m === Infinity || (p.m > NET.link + room * 0.6 && top(a) === top(b))) continue; root[top(a)] = top(b);
    const ends = [...p.ends].map(([site, q]): LinkEnd => ({ site, x: q.x / q.n, z: q.z / q.n })); mine[a]!.push(links.length); mine[b]!.push(links.length);
    links.push({ id: `${sites[a]!.id}|${sites[b]!.id}` as LinkId, a, b, m: Math.round(p.m + room), ends, at: p.at });
  }
  return { key: hashString(posts.map((p) => `${p.x},${p.z}`).join(';')).toString(36), grid: [f.n, f.x0, f.z0, FIELD_M], sites, links, of: mine, near: mine.map((l, i) => l.map((k) => across(links[k]!, i))), owner, back, keys: keysOf(f, sites, sites.findIndex((s) => s.id === homeOf(plan).id)) };
}
function fillSmall(f: Field, owner: Int16Array): void {
  const { n } = f, seen = new Uint8Array(owner.length), list: number[] = [];
  for (let s = 0; s < owner.length; s++) {
    if (owner[s]! >= 0 || seen[s]) continue; list.length = 0; list.push(s); seen[s] = 1; let edge = false;
    for (let k = 0; k < list.length; k++) { const i = list[k]!, c = i % n; if (c === 0 || c === n - 1 || i < n || i >= n * (n - 1)) { edge = true; continue; } for (const j of [i - 1, i + 1, i - n, i + n]) if (owner[j]! < 0 && !seen[j]) { seen[j] = 1; list.push(j); } }
    if (edge || list.length > SMALL) continue;
    for (let left = true; left;) { left = false; const put: [number, number][] = []; for (const i of list) if (owner[i]! < 0) { const o = Math.max(owner[i - 1]!, owner[i + 1]!, owner[i - n]!, owner[i + n]!); if (o >= 0) put.push([i, o]); } for (const [i, o] of put) { owner[i] = o; left = true; } }
  }
}
/** Whoever is nearest comes first; the same as in line/whose.ts. */
function heapOf(key: Float32Array, size: number): { put(i: number): void; take(): number } {
  const h: number[] = [], where = new Int32Array(size).fill(-1), less = (a: number, b: number): boolean => key[a]! < key[b]! || (key[a] === key[b] && a < b);
  const up = (from: number): void => { let at = from; const i = h[at]!; while (at > 0) { const p = (at - 1) >> 1, q = h[p]!; if (!less(i, q)) break; h[at] = q; where[q] = at; at = p; } h[at] = i; where[i] = at; };
  return {
    put(i) { if (where[i]! >= 0) up(where[i]!); else { h.push(i); up(h.length - 1); } },
    take() {
      const top = h[0]; if (top === undefined) return -1; const last = h.pop()!; where[top] = -1; if (h.length === 0) return top;
      let at = 0; for (;;) { let k = at * 2 + 1; if (k >= h.length) break; if (k + 1 < h.length && less(h[k + 1]!, h[k]!)) k++; if (!less(h[k]!, last)) break; h[at] = h[k]!; where[h[at]!] = at; at = k; }
      h[at] = last; where[last] = at; return top;
    },
  };
}

interface Table { site: Map<SiteId, number>; link: Map<LinkId, number> }
const tables = new WeakMap<Net, Table>();
function tableOf(net: Net): Table { let t = tables.get(net); if (!t) tables.set(net, t = { site: new Map(net.sites.map((s, i) => [s.id, i])), link: new Map(net.links.map((l, i) => [l.id, i])) }); return t; }
/** Its number in the net; -1: there is none of that name. */
export const siteNo = (net: Net, id: string): number => tableOf(net).site.get(id as SiteId) ?? -1;
export const linkNo = (net: Net, id: string): number => tableOf(net).link.get(id as LinkId) ?? -1;
export const postOf = (net: Net, id: OutpostId): OutpostDef | undefined => { const i = siteNo(net, id); return i < 0 ? undefined : net.sites[i]!.post ?? undefined; };
export const isPlace = (net: Net, site: number): boolean => net.sites[site]!.post === null;
/** Whoever lives at the other end. */
export const across = (l: Link, site: number): number => (l.a === site ? l.b : l.a);
export const neighbours = (net: Net, site: number): readonly number[] => net.near[site]!;
/** Whose ground meets whose at all, a cliff or a bank between them or not: men up there see whoever stands below, and are part of the ring all the same. Read off the squares, so a page has it too. */
const touching = new WeakMap<Net, readonly (readonly number[])[]>(), TOUCH = 3;
export function besides(net: Net): readonly (readonly number[])[] {
  const had = touching.get(net); if (had) return had; const n = net.grid[0], { owner } = net, much = new Map<number, number>(), out: number[][] = net.sites.map(() => []);
  for (let i = 0; i < owner.length - n; i++) { const a = owner[i]!; if (a < 0) continue; for (const j of [i % n < n - 1 ? i + 1 : -1, i + n]) { const b = j < 0 ? -1 : owner[j]!; if (b < 0 || b === a) continue; const k = Math.min(a, b) * 8192 + Math.max(a, b); much.set(k, (much.get(k) ?? 0) + 1); } }
  for (const [k, m] of much) if (m >= TOUCH) { const a = Math.floor(k / 8192), b = k % 8192; out[a]!.push(b); out[b]!.push(a); } touching.set(net, out); return out;
}
/** The site on whose ground a spot lies; -1: nobody gets there. */
export function siteAt(plan: FrontPlan, x: number, z: number): number { const net = netOf(plan), [n, x0, z0] = net.grid, i = cellOf({ n, x0, z0 }, x, z); return i < 0 ? -1 : net.owner[i]!; }
export const placeOfPost = (net: Net, id: OutpostId): NodeId | null => postOf(net, id)?.of ?? null;

/** Over deep water there is only the road: the middle of the nearest one. */
function bridgeAt(x: number, z: number): [number, number] {
  let best = 26, at: [number, number] = [x, z];
  for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) { const p = r.points[i - 1]!, q = r.points[i]!, dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1))), px = p.x + dx * t, pz = p.z + dz * t, d = hypot(px - x, pz - z); if (d < best) { best = d; at = [px, pz]; } }
  return at;
}
/** The way on foot from one neighbour to the other, from middle to middle, as whoever walks it. Its length is asked for of every link again and again, its points only where somebody looks. */
interface Way { raw: readonly (readonly [number, number])[]; length: number; points: readonly (readonly [number, number])[] | null }
const ways = new WeakMap<Net, Map<number, Way>>();
function wayOf(plan: FrontPlan, link: number): Way {
  const net = netOf(plan), f = fieldOf(plan); let m = ways.get(net); if (!m) ways.set(net, m = new Map()); const had = m.get(link); if (had) return had;
  const l = net.links[link]!, side = (i: number): [number, number][] => { const out: [number, number][] = []; for (let k = i; k >= 0; k = net.back[k]!) out.push([xOf(f, k), zOf(f, k)]); return out; };
  const a = net.sites[l.a]!, b = net.sites[l.b]!, raw: [number, number][] = [...side(l.at[0]).reverse(), ...side(l.at[1])]; raw[0] = [a.x, a.z]; raw[raw.length - 1] = [b.x, b.z];
  let pts = raw; for (let k = 0; k < 3; k++) pts = pts.map((p, i) => { const q = pts[i - 1], s = pts[i + 1]; return q && s ? [(q[0] + 2 * p[0] + s[0]) / 4, (q[1] + 2 * p[1] + s[1]) / 4] : p; });
  let length = 0; for (let i = 1; i < pts.length; i++) length += hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
  const way: Way = { raw: pts, length, points: null }; m.set(link, way); return way;
}
/** Metres from the one to the other. */
export const metresOf = (plan: FrontPlan, link: number): number => wayOf(plan, link).length;
/** Of every link, as a list: for whoever asks for thousands of them. */
const lengths = new WeakMap<Net, Float64Array>();
export function metresAll(plan: FrontPlan): Float64Array { const net = netOf(plan); let l = lengths.get(net); if (!l) lengths.set(net, l = Float64Array.from(net.links, (_, k) => wayOf(plan, k).length)); return l; }
/** All of them at once, before anybody is there: else the first time somebody is sent anywhere costs a step of the server two tenths of a second. */
export function measureWays(plan: FrontPlan): void { metresAll(plan); }
export function footway(plan: FrontPlan, link: number): { readonly points: readonly (readonly [x: number, z: number])[]; readonly length: number } {
  const w = wayOf(plan, link), points = w.points ??= w.raw.map(([x, z]) => (lieAt(x, z).deep > 0.8 && contRoadDistance(x, z) > -0.5 ? bridgeAt(x, z) : [x, z] as const)); return { points, length: w.length };
}
