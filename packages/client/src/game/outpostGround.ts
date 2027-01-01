import { CELL_M, type Structure } from '@frontier/shared';
import { FRONT_PLAN, YARD_R, backed, backingOf, groundShares, hangsOn, isKey, layNow, siteNo, placeOnWay, builtOf, frontLines, hasNet, outpostLook, outpostNet, outpostOf, pageFront, siteName, takeNet, tellPosts, thingsAt, viewKeyOf, type Front, type OutpostDef, type OutpostId, type OutpostServerMsg, type Phases, type NodeId, type OutpostSite, type SiteId, type WireBand, type WireGather, type WireOutpost, type WireShut } from '@frontier/shared/frontline';
import { landBuilt } from './landCollision.ts';
import { oursLine } from './oursLine.ts';

/**
 * The front that moves, as the page has it (shared/src/frontline/outposts): the server sends the net once and then how each outpost stands and who is on the road; what stands there follows from
 * the same yards on both sides of the wire. One for the whole session, like frontGround. Without a net there is no such front here, and everything below says nothing.
 */
export type OutpostNow = WireOutpost & { /** Client ms of the last word about it. */ readonly said: number };
export type BandNow = Omit<WireBand, 'way'> & { readonly way: readonly (readonly [x: number, z: number])[]; readonly said: number; readonly long: number };
/** Some of them come together somewhere, to go for one of ours. */
export type GatherNow = WireGather & { readonly said: number };
const SIGHT_M = 230, GONE_M = 440, cellOf = (v: number): number => Math.floor(v / CELL_M);
let posts = new Map<OutpostId, OutpostNow>(), bands = new Map<number, BandNow>(), front: Front | null = null, lines: ReturnType<typeof frontLines> | null = null, of: Phases = () => undefined, list: readonly OutpostDef[] = [];
let burning = '', shut = new Map<NodeId, WireShut & { readonly said: number }>(), fresh: Front | null = null, gathers: readonly GatherNow[] = [];
let hung: { of: Front | null; by: Map<OutpostId, number> } = { of: null, by: new Map() };
/** Who sends whom his men is asked of how many there are, not only of who has what. */
const meshNow = (): { f: Front; b: ReturnType<typeof backingOf> } | null => { if (!there()) return null; const f = (fresh ??= pageFront(FRONT_PLAN, of, posts)); return { f, b: backingOf(outpostNet(FRONT_PLAN), f.o, layNow(f)) }; };
const built = new Map<OutpostId, string>(), watching = new Set<(x: number, z: number, r: number) => void>(), stoking = new Set<() => void>(), EMPTY: Omit<WireOutpost, 'id'> = { by: 'theirs', men: 0, lvl: 0 };
const wireOf = (id: OutpostId): OutpostNow => posts.get(id) ?? { id, ...EMPTY, said: 0 }, keyOf = (id: OutpostId): string => viewKeyOf(outpostLook(wireOf(id)));
/** Of one state of one of them: what stands there. */
const things = new Map<string, ReturnType<typeof thingsAt>>();
function thingsOf(d: OutpostDef): ReturnType<typeof thingsAt> { const key = `${d.id}${keyOf(d.id)}`; let t = things.get(key); if (!t) { if (things.size > 400) things.delete(things.keys().next().value!); things.set(key, t = thingsAt(FRONT_PLAN, d, outpostLook(wireOf(d.id)))); } return t; }
function build(d: OutpostDef): void { const t = thingsOf(d); built.set(d.id, keyOf(d.id)); landBuilt(`post:${d.id}`, t.structures.length || t.clears.length ? builtOf(t.structures, t.clears) : null); }
/** Those whose yard reaches into a cell, by cell: there are a couple of hundred of them. */
let cells = new Map<number, OutpostDef[]>(); const keyAt = (cx: number, cz: number): number => (cx + 4096) * 8192 + cz + 4096, REACH = YARD_R + 14;
const inCell = (cx: number, cz: number): readonly OutpostDef[] => cells.get(keyAt(cx, cz)) ?? [];
const inside = (cx: number, cz: number, q: { x: number; z: number }, r = 0): boolean => Math.abs(q.x - (cx + 0.5) * CELL_M) <= CELL_M / 2 + r && Math.abs(q.z - (cz + 0.5) * CELL_M) <= CELL_M / 2 + r;
function sort(): void {
  list = outpostNet(FRONT_PLAN).sites.flatMap((s) => (s.post ? [s.post] : [])); cells = new Map();
  for (const d of list) for (let cx = cellOf(d.x - REACH); cx <= cellOf(d.x + REACH); cx++) for (let cz = cellOf(d.z - REACH); cz <= cellOf(d.z + REACH); cz++) { const k = keyAt(cx, cz), l = cells.get(k); if (l) l.push(d); else cells.set(k, [d]); }
}
const changed = (): void => { front = null; fresh = null; lines = null; outposts.version++; };
const there = (): boolean => list.length > 0;

export const outposts = {
  /** Another number whenever one of them, or a place, has changed hands. */ version: 0,
  /** Whether there is such a front in this world. */ there,
  take(m: OutpostServerMsg, now: number): void {
    if (m.net && (!hasNet(FRONT_PLAN) || outpostNet(FRONT_PLAN).key !== m.net.key || !there())) { takeNet(FRONT_PLAN, m.net); sort(); }
    if (!there()) return; if (m.line) oursLine.take(m.line);
    const before = m.full ? list.map((d) => [d, keyOf(d.id)] as const) : m.list.flatMap((w) => { const d = outpostOf(outpostNet(FRONT_PLAN), w.id); return d ? [[d, keyOf(d.id)] as const] : []; }), whose = JSON.stringify(m.list.map((w) => [posts.get(w.id)?.by, posts.get(w.id)?.held]));
    if (m.full) posts = new Map(); for (const w of m.list) posts.set(w.id, { ...w, said: now }); if (m.list.length || m.full) fresh = null;
    if (m.shut || m.full) shut = new Map((m.shut ?? []).map((q) => [q.id, { ...q, said: now }]));
    if (m.gathers || m.full) gathers = (m.gathers ?? []).map((q) => ({ ...q, said: now }));
    for (const [d, was] of before) if (keyOf(d.id) !== was) { if (built.has(d.id)) build(d); for (const tell of watching) tell(d.x, d.z, YARD_R); }
    tellPosts(FRONT_PLAN, list.map((d) => ({ d, w: wireOf(d.id) })));
    if (m.bands) bands = new Map(m.bands.flatMap((b) => { const had = bands.get(b.id), way = b.way ? pairs(b.way) : had?.way; return way ? [[b.id, { ...b, way, long: b.way ? lengthOf(way) : had!.long, said: now }] as const] : []; }));
    if (m.full || JSON.stringify(m.list.map((w) => [w.by, w.held])) !== whose) changed();
    const word = outposts.fires().map((f) => f.id + f.by).join(); if (word !== burning) { burning = word; for (const tell of stoking) tell(); }
  },
  /** Who has which place, as the server last said. */
  places(phases: Phases): void { of = phases; if (there()) changed(); },
  /** Whose ground is whose, and who is cut off (shared outposts/ask.ts). Null: no such front here, or nobody has said anything of it yet. */
  front(): Front | null { return there() ? (front ??= pageFront(FRONT_PLAN, of, posts)) : null; },
  /** Where the line runs. */ lines(): readonly (readonly (readonly [number, number])[])[] { const f = outposts.front(); return f ? (lines ??= frontLines(f)) : []; },
  all: (): readonly OutpostDef[] => list, now: wireOf, name: (id: SiteId): string => siteName(FRONT_PLAN, id),
  /** The nearest one within `m` metres. */
  near(x: number, z: number, m: number): OutpostDef | null { let best: OutpostDef | null = null, far = m; for (const d of list) { const q = Math.hypot(d.x - x, d.z - z); if (q < far) { far = q; best = d; } } return best; },
  /** Where somebody sits at a fire: its smoke is seen from far. */
  fires: (): readonly { id: OutpostId; x: number; z: number; by: 'ours' | 'theirs' }[] => list.flatMap((d) => { const w = wireOf(d.id); return w.men >= 1 && w.by ? [{ id: d.id, x: d.x, z: d.z, by: w.by }] : []; }),
  /** Said whenever another one burns, or one has gone out. */ stoked(fn: () => void): () => void { stoking.add(fn); return () => { stoking.delete(fn); }; },
  /** A place of theirs that is shut in, and what is left in its stores; undefined: it is not. */ shut: (id: NodeId): (WireShut & { readonly said: number }) | undefined => shut.get(id),
  /** So many of ours are cut off if this one falls; and for how many ms more our army does not go on from a place. */
  hangs(id: OutpostId): number { const f = outposts.front(); if (!f) return 0; if (hung.of !== f) hung = { of: f, by: new Map() }; let n = hung.by.get(id); if (n === undefined) hung.by.set(id, n = hangsOn(FRONT_PLAN, outpostNet(FRONT_PLAN), layNow(f), siteNo(outpostNet(FRONT_PLAN), id))); return n; },
  rests: (id: NodeId): number => of(id)?.rests ?? 0,
  /** So much of the ground round a place is ours, 0 to 1. */ share(id: NodeId): number { const m = meshNow(); return m ? groundShares({ net: outpostNet(FRONT_PLAN), l: layNow(m.f) }).get(id) ?? 0 : 0; },
  /** On ground that is worth a camp. */ isCamp: (id: OutpostId): boolean => there() && isKey(outpostNet(FRONT_PLAN), siteNo(outpostNet(FRONT_PLAN), id)),
  /** Who hangs on whom, of theirs: the camp or place that sends one its men, and all that get theirs from here. */
  ties(id: SiteId): { readonly from: OutpostSite | null; readonly to: readonly OutpostSite[] } {
    const m = meshNow(), net = outpostNet(FRONT_PLAN), i = siteNo(net, id); if (!m || i < 0) return { from: null, to: [] }; const { b } = m, l = layNow(m.f), site = (k: number): OutpostSite | null => net.sites[k] ?? null; if (l.side[i] !== 'theirs') return { from: null, to: [] };
    const camps = net.sites[i]!.post ? [] : net.sites.filter((_, k) => l.camp[k] && b.town.from[k] === i); return { from: !net.sites[i]!.post ? null : site(l.camp[i] ? b.town.from[i]! : b.by.from[i]!), to: [...camps, ...backed(b, l, i).map((k) => net.sites[k]!).filter((q) => q.post && wireOf(q.post.id).men >= 1)] };
  },
  /** Where they gather, and for what. */ gathers: (): readonly GatherNow[] => gathers, /** Where one of these sites lies. */ site: (id: SiteId): OutpostSite | null => (there() ? outpostNet(FRONT_PLAN).sites[siteNo(outpostNet(FRONT_PLAN), id)] ?? null : null),
  bands: (): Iterable<BandNow> => bands.values(),
  /** Where they are by now: told now and then, reckoned in between. */
  bandAt(b: BandNow, now: number): { x: number; z: number; yaw: number } { return placeOnWay(b.way, metres(b, now), { x: 0, z: 0, yaw: 0 }); },
  /** ms until they are there, if nobody holds them up. */ bandEta: (b: BandNow, now: number): number => ((b.long - metres(b, now)) / (b.mps || 2.2)) * 1000,
  /** Once per frame: at most one of them is laid out. */
  work(x: number, z: number): void {
    if (!there()) return; oursLine.work(x, z);
    for (const d of list) if (!built.has(d.id) && Math.abs(d.x - x) < SIGHT_M && Math.abs(d.z - z) < SIGHT_M) { build(d); return; }
    if (Math.random() < 0.01) for (const id of built.keys()) { const d = outpostOf(outpostNet(FRONT_PLAN), id); if (d && Math.hypot(d.x - x, d.z - z) < GONE_M) continue; built.delete(id); landBuilt(`post:${id}`, null); }
  },
  cell(cx: number, cz: number): readonly Structure[] { const l = inCell(cx, cz); return l.length ? l.flatMap((d) => thingsOf(d).structures.filter((q) => cellOf(q.x) === cx && cellOf(q.z) === cz)) : []; },
  clears(cx: number, cz: number): readonly { x: number; z: number; r: number }[] { const l = inCell(cx, cz); return l.length ? l.flatMap((d) => thingsOf(d).clears).filter((c) => inside(cx, cz, c, c.r)) : []; },
  watch(fn: (x: number, z: number, r: number) => void): () => void { watching.add(fn); return () => { watching.delete(fn); }; },
};
const metres = (b: BandNow, now: number): number => Math.min(b.long, b.at + (b.mps * Math.max(0, now - b.said)) / 1000);
const pairs = (v: readonly number[]): (readonly [number, number])[] => { const out: (readonly [number, number])[] = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i]!, v[i + 1]!]); return out; };
const lengthOf = (w: readonly (readonly [number, number])[]): number => w.reduce((m, p, i) => (i ? m + Math.hypot(p[0] - w[i - 1]![0], p[1] - w[i - 1]![1]) : 0), 0);
