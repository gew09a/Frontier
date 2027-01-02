import { atan2 } from '../../exact.ts';
import { contSites, theLand } from '../../continent/index.ts';
import { placeOf } from '../places/types.ts';
import { nodeOf, roomOf } from '../theatre.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import { sizeOfZone } from './pace.ts';
import { emptiesAt, storesOf } from './mesh/cut.ts';
import { blowsOf } from './mesh/ring.ts';
import { MESH } from './tuning.ts';
import { layNow, type Front } from './ask.ts';
import { etaMs, linkBetween, paceOf } from './men.ts';
import { partyOf } from './push/back.ts';
import { footway, giveNet, netOf } from './net.ts';
import type { Band, OutpostsWar } from './state.ts';
import { levelOf, type WallLevel } from './ours/works.ts';
import type { WallId } from './ours/ring.ts';
import type { Link, LinkId, Net, OutpostId, Side, Site, SiteId } from './types.ts';
import { LIES } from './worth.ts';
import type { YardView } from './yard.ts';

/**
 * The front on the wire. The net is worked out once, by the server when it starts, and sent to whoever comes in: a page never works it out, so nobody waits for it and nobody can have another one.
 * It says for which land it is.
 */
export interface WireNet { readonly land: string; readonly key: string; /** Squares to a side, the first of them, and metres to one. */ readonly grid: Net['grid']; /** x, z in tenths, what it sits on, what it is worth in tenths, beside a road, in whose ground (number of the place, -1). */ readonly posts: readonly (readonly [number, number, number, number, 0 | 1, number])[]; /** Neighbours, two numbers each. */ readonly links: readonly number[]; /** Those on ground worth a camp. */ readonly keys: readonly number[]; /** Whose ground each square is: runs of the same, packed. */ readonly owner: string }
const packed = new WeakMap<Net, WireNet>();
export function wireNet(plan: FrontPlan): WireNet {
  const net = netOf(plan), had = packed.get(net); if (had) return had; const no = new Map(plan.nodes.map((n, i) => [n.id, i]));
  const w: WireNet = { land: theLand().hash ?? '', key: net.key, grid: net.grid, posts: net.sites.flatMap((s) => (s.post ? [[Math.round(s.x * 10), Math.round(s.z * 10), LIES.indexOf(s.post.lie), Math.round(s.post.worth * 10), s.post.road ? 1 : 0, s.post.of ? no.get(s.post.of)! : -1] as const] : [])), links: net.links.flatMap((l) => [l.a, l.b]), keys: net.keys, owner: pack(net.owner) };
  packed.set(net, w); return w;
}
/** Three bytes in four letters: this package knows neither Node nor a browser. */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function text(b: readonly number[]): string { let s = ''; for (let i = 0; i < b.length; i += 3) { const v = (b[i]! << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0); s += LETTERS[v >> 18]! + LETTERS[(v >> 12) & 63]! + (i + 1 < b.length ? LETTERS[(v >> 6) & 63]! : '=') + (i + 2 < b.length ? LETTERS[v & 63]! : '='); } return s; }
function bytes(s: string): number[] { const out: number[] = []; for (let i = 0; i + 3 < s.length; i += 4) { const q = [0, 1, 2, 3].map((k) => LETTERS.indexOf(s[i + k]!)), v = (q[0]! << 18) | (q[1]! << 12) | (Math.max(0, q[2]!) << 6) | Math.max(0, q[3]!); out.push(v >> 16); if (q[2]! >= 0) out.push((v >> 8) & 255); if (q[3]! >= 0) out.push(v & 255); } return out; }
/** Runs of the same number, each as the number and how often, seven bits to a byte, as text. */
function pack(v: Int16Array): string { const out: number[] = [], put = (n: number): void => { let q = n; while (q > 127) { out.push((q & 127) | 128); q >>>= 7; } out.push(q); }; for (let i = 0; i < v.length;) { let k = i; while (k < v.length && v[k] === v[i]) k++; put(v[i]! + 1); put(k - i); i = k; } return text(out); }
function unpack(text: string, n: number): Int16Array { const s = bytes(text), out = new Int16Array(n); let i = 0, at = 0; const take = (): number => { let v = 0, by = 0; for (;;) { const b = s[i++]!; v |= (b & 127) << by; if (b < 128) return v; by += 7; } }; while (i < s.length && at < n) { const v = take() - 1, k = take(); out.fill(v, at, at + k); at += k; } return out; }
/** On the page, once: from then on it has the same net as the server, but for the ways on foot, which nobody there asks for. */
export function takeNet(plan: FrontPlan, w: WireNet): Net {
  const places: Site[] = plan.nodes.map((d) => ({ id: d.id, x: d.x, z: d.z, room: roomOf(d), post: null })), sites: Site[] = [...places, ...w.posts.map(([x, z, lie, worth, road, of], k): Site => { const id: OutpostId = `o${k}`; return { id, x: x / 10, z: z / 10, room: 0, post: { id, x: x / 10, z: z / 10, lie: LIES[lie]!, worth: worth / 10, road: road === 1, of: of < 0 ? null : plan.nodes[of]!.id } }; })];
  const links: Link[] = [], of: number[][] = sites.map(() => []); for (let i = 0; i + 1 < w.links.length; i += 2) { const a = w.links[i]!, b = w.links[i + 1]!; of[a]!.push(links.length); of[b]!.push(links.length); links.push({ id: `${sites[a]!.id}|${sites[b]!.id}` as LinkId, a, b, m: 0, ends: [], at: [-1, -1] }); }
  const net: Net = { key: w.key, grid: w.grid, sites, links, of, near: of.map((l, i) => l.map((k) => (links[k]!.a === i ? links[k]!.b : links[k]!.a))), owner: unpack(w.owner, w.grid[0] * w.grid[0]), back: new Int32Array(0), keys: w.keys }; giveNet(plan, contSites(), net); return net;
}
/** The square a spot lies in, on the grid of the net. */
export const squareOf = ([n, x0, z0, step]: WireNet['grid'], x: number, z: number): number => { const c = Math.round((x - x0) / step), r = Math.round((z - z0) / step); return c < 0 || r < 0 || c >= n || r >= n ? -1 : r * n + c; };

/** One outpost as the page has to know it. What nobody has said anything of is theirs, and empty. */
export interface WireOutpost {
  id: OutpostId; /** Whose; left out: nobody's. */ by?: Side; men: number; /** In quarters of a stage, 0 to 16. */ lvl: number; /** At the front; behind it, and coming down. */ front?: true; strip?: true; /** Something stood there. */ gone?: true; /** What still stands of the others', in quarters. */ ruin?: number; /** No way leads to it any more. */ cut?: true;
  /** Taken, and by whom it has to be held; ms until those who are to join it are there (left out: nobody is on his way), or 0: they are, and it touches no ground of theirs. */ held?: Side; due?: number; /** Of ours: which way it looks, and the strong point it belongs to; itself: it is one. */ face?: number; under?: OutpostId; /** Somebody is at it: so many of those who have come. */ foes?: number; /** The banner goes up: in twentieths. */ up?: number; /** A fort of theirs whose gate is shut (server outposts/defend.ts). */ shut?: true; /** Of theirs: dug in because a push threatens to go there (push/), though their front is not near yet. */ dug?: true;
}
/** What one sees there: the same on both sides of the wire, so that both have the same walls. */
export const outpostLook = (w: WireOutpost): YardView => { const side = w.by ?? w.held ?? null; return { side, level: w.lvl, gone: w.gone === true, ...(side === 'ours' && w.face !== undefined ? { face: w.face, strong: w.under === w.id } : {}), ...(w.held ? { held: true } : {}), ...(w.ruin ? { ruin: { of: side === 'theirs' ? 'ours' : 'theirs', level: w.ruin } } : {}), ...(w.shut ? { shut: true } : {}) }; };
export interface WireBand { id: number; side: Side; job: Band['job']; why?: Band['why']; men: number; load: number; /** Metres along `way`, and m/s; 0: they stand and fight. */ at: number; mps: number; /** x and z of every point of it, one after the other; only the first time, and when it changes. */ way?: readonly number[]; to: SiteId }
export type OutpostServerMsg = { t: 'outposts'; /** To whoever comes in. */ net?: WireNet; full: boolean; list: WireOutpost[]; /** All that anybody may know of. */ bands?: WireBand[]; /** Our own line, all of it, whenever something of it is another (ours/). */ line?: WireOurs; /** Places of theirs they have given up because our line has come to them, all of them, whenever that has changed (haunts/theirs.ts). */ gone?: readonly string[]; /** Places of theirs that are shut in, all of them, whenever that has changed. */ shut?: WireShut[]; /** Who of them gathers where, to push back; all of it, whenever that has changed. */ gathers?: WireGather[] };
export type WireOurs = readonly (readonly [WallId, WallLevel])[];
export const wireOurs = (o: OutpostsWar): WireOurs => Object.entries(o.line ?? {}).map(([id, w]) => [id, levelOf(w)] as const).filter(([, l]) => l !== 0);
/** `left`: in twentieths, what is in its stores; `ms`: so long until they are empty, if the ring holds. */
export interface WireShut { readonly id: NodeId; readonly left: number; readonly ms: number }
/** Of supplies that last for days nobody needs the minutes. */
const SAYS = 10 * 60_000;
export function wireShut(f: Front): WireShut[] { return Object.entries(f.o.towns ?? {}).flatMap(([id, t]) => { if (t.cut === undefined) return []; const left = f.o.food?.[id as NodeId] ?? 1; return [{ id: id as NodeId, left: Math.ceil(left * 20) / 20, ms: Math.round((left * storesOf(nodeOf(f.plan, id as NodeId)) * 3_600_000) / /* As fast as it goes with as many of us as are about. */ emptiesAt(f.o, nodeOf(f.plan, id as NodeId).ring) / SAYS) * SAYS }]; }); }

/** Since when and until when, on the server's clock of the war, is nobody's business: `ms` is how long it still takes until they set out. */
export interface WireGather { readonly at: SiteId; readonly aim: OutpostId; readonly men: number; readonly ms: number }
/** `men`: who of them is there or on his way there by now, not what they would like to have. */
export const wireGathers = (o: OutpostsWar, now: number): WireGather[] => (o.pushes ?? []).flatMap((p) => (p.party ? [{ at: p.party.at, aim: p.party.aim, men: partyOf(o, p.party), ms: Math.max(0, Math.round(p.party.until - now)) }] : [])).concat(blowsOf(o).map((b) => ({ at: b.at, aim: b.aim, men: b.men, ms: Math.max(0, Math.round(b.until - now)) })));

export function wireOutposts(f: Front, up: ReadonlyMap<OutpostId, number>): WireOutpost[] {
  const net = netOf(f.plan), l = layNow(f), out: WireOutpost[] = [];
  net.sites.forEach((s, i) => {
    if (!s.post) return; const id = s.post.id, w = f.o.posts[id]!, raise = up.get(id); if (w.by === 'theirs' && w.men < 0.5 && w.built < 0.25 && !w.fight && !w.held && !w.trace && !w.ruin && raise === undefined && l.fed[i]) return;
    const joins = w.held ? f.o.bands.filter((b) => b.job === 'join' && b.side === w.held!.by && b.via.at(-1) === id) : [];
    out.push({ id, ...(w.by ? { by: w.by } : {}), men: Math.ceil(w.men - 1e-6), lvl: Math.floor(w.built * 4 + 1e-6), ...(l.front[i] ? { front: true as const } : {}), ...(!l.front[i] && w.trace && w.built > 0 ? { strip: true as const } : {}), ...(w.trace ? { gone: true as const } : {}), ...(w.ruin ? { ruin: Math.ceil(w.ruin.built * 4) } : {}), ...(w.by === 'ours' && w.face !== undefined ? { face: w.face } : {}), ...(w.by === 'ours' && w.under !== undefined && l.front[i] ? { under: w.under } : {}), ...(w.by && !l.fed[i] ? { cut: true as const } : {}), ...(w.held ? { held: w.held.by, ...(joins.length ? { due: Math.round(Math.min(...joins.map((b) => etaMs(f.plan, b))) / 1000) * 1000 } : w.held.came ? { due: 0 } : {}) } : {}), ...(w.fight ? { foes: Math.ceil(w.fight.left) } : {}), ...(raise !== undefined ? { up: Math.floor(raise * 20) / 20 } : {}), ...(l.push?.ahead.has(i) ? { dug: true as const } : {}) });
  });
  return out;
}
/** Ours, and those of theirs whom our people can see: who comes for one of ours, and whoever passes near one. */
const SEEN_M = 480;
export function wireBands(f: Front, known: ReadonlySet<number>, stands: (b: Band) => boolean): WireBand[] {
  const net = netOf(f.plan), l = layNow(f), ours = net.sites.filter((s, i) => l.side[i] === 'ours' || (s.post && f.o.posts[s.post.id]!.held?.by === 'ours'));
  return f.o.bands.flatMap((b): WireBand[] => {
    const p = whereBand(f.plan, b); if (b.side === 'theirs' && b.job !== 'take' && !ours.some((s) => Math.abs(s.x - p.x) < SEEN_M && Math.abs(s.z - p.z) < SEEN_M)) return [];
    return [{ id: b.id, side: b.side, job: b.job, ...(b.why ? { why: b.why } : {}), men: Math.ceil(b.men), load: Math.round(b.load), at: Math.round(gone(f.plan, b) + b.at), mps: stands(b) ? 0 : paceOf(b), to: b.via.at(-1)!, ...(known.has(bandKey(b)) ? {} : { way: wayOfBand(f.plan, b).flatMap(([x, z]) => [Math.round(x), Math.round(z)]) }) }];
  });
}
/** Another number whenever its way is another one: only then it goes over the wire again. */
export const bandKey = (b: Pick<Band, 'id' | 'turn'>): number => b.id * 256 + ((b.turn ?? 0) % 256);
/** All of its way from where it set out, as it was then: whoever draws it does not have to know which part is done. */
interface Way { points: readonly (readonly [number, number])[]; /** Metres to the end of every leg, by the site there. */ legs: ReadonlyMap<string, number> }
const ways = new Map<string, Way>();
function fullWay(plan: FrontPlan, b: Band): Way {
  const key = `${netOf(plan).key}:${b.id}:${b.turn ?? 0}:${b.home}:${b.via.at(-1)}`, had = ways.get(key); if (had) return had;
  const points: (readonly [number, number])[] = [], legs = new Map<string, number>([[b.from, 0]]); let from: SiteId = b.from, m = 0;
  for (const id of b.via) { const net = netOf(plan), k = linkBetween(net, from, id); if (k < 0) break; const w = footway(plan, k), p = net.sites[net.links[k]!.a]!.id === from ? w.points : [...w.points].reverse(); points.push(...(points.length ? p.slice(1) : p)); m += w.length; legs.set(id, m); from = id; }
  if (ways.size > 200) ways.delete(ways.keys().next().value!); const way = { points, legs }; ways.set(key, way); return way;
}
const gone = (plan: FrontPlan, b: Band): number => fullWay(plan, b).legs.get(b.from) ?? 0;
export const wayOfBand = (plan: FrontPlan, b: Band): readonly (readonly [number, number])[] => fullWay(plan, b).points;
/** The point so many metres along a way, and which way one looks there. */
export function placeOnWay(points: readonly (readonly [number, number])[], at: number, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } {
  let left = Math.max(0, at); for (let i = 1; i < points.length; i++) { const a = points[i - 1]!, b = points[i]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz); if (left <= l || i === points.length - 1) { const t = l > 0 ? Math.min(1, left / l) : 0; out.x = a[0] + dx * t; out.z = a[1] + dz * t; out.yaw = atan2(dx, dz); return out; } left -= l; }
  if (points[0]) { out.x = points[0][0]; out.z = points[0][1]; } return out;
}
export const whereBand = (plan: FrontPlan, b: Band, behind = 0, out = { x: 0, z: 0, yaw: 0 }): { x: number; z: number; yaw: number } => placeOnWay(wayOfBand(plan, b), gone(plan, b) + b.at - behind, out);
export const metresAlong = (plan: FrontPlan, b: Band): number => gone(plan, b) + b.at;
