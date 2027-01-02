import { hypot } from '../../exact.ts';
import { stirUp, tierAt, tierOf, type Tier } from '../alert.ts';
import { BY_OUTPOSTS } from '../line/whose.ts';
import { isOurs, isWon, type War } from '../state.ts';
import { homeOf } from '../theatre.ts';
import { lastFell } from '../places/storm.ts';
import { WAR } from '../tuning.ts';
import { landOf, type FrontPlan, type NodeId } from '../types.ts';
import type { Step } from '../war/step.ts';
import { roomIn, wholeAt } from '../war/theirs.ts';
import { cutOffAt, groundAt, layNow, type Front } from './ask.ts';
import { grownBy } from './mesh/want.ts';
import { netOf } from './net.ts';
import { answersFor, fedShare, reachOf, ringOf } from './pace.ts';
import { fieldAt, freeAt, mendReady, roomAt, sendFrom } from './ready.ts';
import type { OutpostsWar, Places } from './state.ts';
import { beginOutposts, giveUp, outpostDeed, outpostsFrom, tendOutposts, type OutpostDeed, type OutpostNews, type OutpostsAround } from './step.ts';
import { MEN, MESH } from './tuning.ts';
import type { OutpostId } from './types.ts';

/** The front as a part of the war: men come out of the places and go back into them, the war's clock is its clock, and what happens at an outpost wakes the land as everything else does. */
/** Whoever is fought over is nobody's: nobody sets out from there. `near`: people of ours at a place of theirs, which then keeps its men. */
export const placesOf = (plan: FrontPlan, w: War, near?: Partial<Record<NodeId, number>>, inside: Partial<Record<NodeId, number>> | undefined = near): Places => ({
  side(id) { const n = w.nodes[id]; return n.phase === 'enemy' ? (isWon(w, landOf(id)) ? null : 'theirs') : isOurs(n) || n.phase === 'staging' ? 'ours' : null; },
  men: (id) => (w.nodes[id].phase === 'enemy' ? w.budget[id] ?? 0 : w.nodes[id].garrison),
  // Theirs: those who lie ready round the place, and hardly any of those who keep its streets. They go first, and who comes back fills the streets first.
  spare: (id, urgent) => (w.nodes[id].phase === 'enemy' ? ((near?.[id] ?? 0) > 0 && w.now - w.nodes[id].aboutAt < WAR.place.holds ? 0 : freeAt(plan, w, id) + Math.max(0, (w.budget[id] ?? 0) - wholeAt(plan, id) * fedShare(w.front, id) * (urgent ? MEN.keeps.reserve : MEN.keeps.share))) : w.nodes[id].garrison - (id === homeOf(plan).id ? MEN.keeps.ours : MEN.keeps.place)),
  move(id, n) {
    if (w.nodes[id].phase !== 'enemy') { w.nodes[id].garrison = Math.max(0, w.nodes[id].garrison + n); return; } const ready = fieldAt(plan, w, id), have = w.budget[id] ?? 0, home = n < 0 ? Math.min(0, n + freeAt(plan, w, id)) : Math.min(n, Math.max(0, wholeAt(plan, id) * fedShare(w.front, id) - have));
    w.budget[id] = Math.max(0, have + home); if (w.front && n !== home) (w.front.field ??= {})[id] = Math.max(0, ready + n - home);
  },
  call(id, n) { sendFrom(plan, w, id, n); }, mend(id, ms) { mendReady(plan, w, id, ms); },
  contested: (id) => w.nodes[id].phase === 'contested' && !isOurs(w.nodes[id]),
  ready: (id) => fieldAt(plan, w, id), room: (id) => roomIn(plan, w, id),
  whole: (id) => roomAt(plan, id) * (w.front?.towns?.[id]?.cut === undefined ? 1 : w.front.food?.[id] ?? 1),
  /** Somebody of theirs has just fallen in there, and we are still about. */
  stormed(id) { const n = w.nodes[id], last = lastFell(n); return n.phase === 'enemy' && (inside?.[id] ?? 0) > 0 && last > 0 && w.now - last < MESH.help.hits ? inside![id]! : 0; },
  about: (id) => near?.[id] ?? 0,
  reach() { return reachOf(plan, this.side); },
  // No more than its stores feed: a town that was starved and is open again does not fill up by road in an hour or two while there is hardly anything to eat in it.
  lack: (id) => (w.nodes[id].phase === 'enemy' ? Math.max(0, wholeAt(plan, id) * fedShare(w.front, id) - (w.budget[id] ?? 0)) + Math.max(0, roomAt(plan, id) * (w.front?.food?.[id] ?? 1) - fieldAt(plan, w, id)) : 0),
});
/** How seriously the land takes us: that of the land in which the war is, the loudest of them. */
const alarmOf = (w: War): number => Object.values(w.lands).reduce((m, l) => (l.mode === 'war' ? Math.max(m, tierOf(l.alert)) : m), 0);
const around = (s: Step, news: OutpostNews[]): OutpostsAround => ({ now: s.now, online: s.w.online > 0 && s.now - s.w.onlineSince >= WELCOME_MS ? s.w.online : 0, alarm: alarmOf(s.w), dice: s.w, near: s.a.posts?.near ?? {}, ...(s.a.posts?.heads ? { heads: s.a.posts.heads } : {}), seen: s.a.posts?.seen ?? new Set(), news });
/** Whoever comes back to an empty server finds everything where it was for a moment. */
const WELCOME_MS = 5000;

/** How well led and armed whoever comes out of a place to the outposts is: as in the place itself, and never less than how the zone answers by now (tuning.ts, `PACE.answer.tier`). */
export function postTier(plan: FrontPlan, w: War, of: NodeId): Tier {
  const own = tierAt(plan, w, of), f = frontIn(plan, w); if (!f) return own; let all = tiers.get(f.o); if (!all) { const ans = answersFor(netOf(plan), layNow(f).side, f.o.crowd ?? w.online, f.o); tiers.set(f.o, all = Object.fromEntries(Object.entries(ans).map(([l, a]) => [l, a.tier]))); }
  return Math.min(3, Math.max(own, all[landOf(of)] ?? 0, Math.floor(grownBy(f.o).tier + 1e-6))) as Tier;
}
const tiers = new WeakMap<OutpostsWar, Readonly<Record<string, number>>>();

/** Once a step. */
export function tendFront(s: Step): void { if (!s.w.front) return; const news: OutpostNews[] = []; tendOutposts(s.plan, s.w.front, placesOf(s.plan, s.w, s.a.near, s.a.inside), s.dt, around(s, news)); hear(s, news); }
export function frontDeed(s: Step, d: OutpostDeed): void {
  if (!s.w.front) return; const news: OutpostNews[] = []; outpostDeed(s.plan, s.w.front, placesOf(s.plan, s.w), d, { ...around(s, news), online: Math.max(1, s.w.online) }); if (d.t === 'fell' || d.t === 'foe') wake(s, d.id, WAR.alert.man * 0.5 * d.n); hear(s, news);
}
function hear(s: Step, news: readonly OutpostNews[]): void { for (const n of news) if (n.t === 'outpostTaken' && n.by === 'ours') wake(s, n.id, WAR.alert.camp); s.news.push(...news); }
function wake(s: Step, id: OutpostId, much: number): void { const net = netOf(s.plan), of = net.sites.find((q) => q.id === id)?.post?.of; if (of && s.w.nodes[of].phase === 'enemy') stirUp(s.plan, s.w, of, much, s.now); }
/** What was saved, or the first morning. A war older than this front, or on another land, begins one: ours is what lies round the portal and round every place we have. */
export function openFront(plan: FrontPlan, w: War, saved: unknown): OutpostsWar { const p = placesOf(plan, w), o = outpostsFrom(plan, saved) ?? beginOutposts(plan, p, w.now, alarmOf(w)); giveUp(plan, o, p); return o; }

// ── The roads: whoever sits beside one has it ───────────────────────────────────
export interface RoadPost { readonly id: OutpostId; /** Its number in the net, and metres along the road from its first end. */ readonly site: number; readonly at: number }
const BESIDE_M = 75, roads = new WeakMap<object, readonly (readonly RoadPost[])[]>();
/** Of every road between two places: the outposts beside it. */
export function postsOnRoads(plan: FrontPlan): readonly (readonly RoadPost[])[] {
  const net = netOf(plan), had = roads.get(net); if (had) return had;
  const out: RoadPost[][] = plan.ways.map((w) => {
    const list: RoadPost[] = []; net.sites.forEach((s, site) => { if (!s.post?.road) return; let best = BESIDE_M, at = -1, gone = 0; for (let i = 1; i < w.points.length; i++) { const [ax, az] = w.points[i - 1]!, [bx, bz] = w.points[i]!, dx = bx - ax, dz = bz - az, l = hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / (l * l))), d = hypot(ax + dx * t - s.x, az + dz * t - s.z); if (d < best) { best = d; at = gone + t * l; } gone += l; } if (at >= 0) list.push({ id: s.post.id, site, at }); });
    return list.sort((a, b) => a.at - b.at);
  });
  roads.set(net, out); return out;
}
/** Those on all the roads that lead to a place. */
export function postsRound(plan: FrontPlan, id: NodeId): readonly RoadPost[] { const seen = new Set<OutpostId>(), out: RoadPost[] = []; plan.ways.forEach((w, i) => { if (w.a === id || w.b === id) for (const p of postsOnRoads(plan)[i]!) if (!seen.has(p.id)) { seen.add(p.id); out.push(p); } }); return out; }
const sits = (o: OutpostsWar, p: RoadPost, side: 'ours' | 'theirs'): boolean => { const w = o.posts[p.id]; return w?.by === side && w.men >= 1; };
/** Theirs beside it: no wagon of ours gets through. Ours beside it: no column of theirs. */
export const roadHeldBy = (plan: FrontPlan, o: OutpostsWar, way: number, side: 'ours' | 'theirs'): boolean => postsOnRoads(plan)[way]!.some((p) => sits(o, p, side));

/** They can come at a place of ours: their ground touches it, or open ground nobody of ours holds leads there. Whoever has closed the ring round it has it behind his line, and no siege passes that. */
export function openToThem(plan: FrontPlan, w: War, id: NodeId): boolean {
  const f = frontIn(plan, w); if (!f) return true; const net = netOf(plan), l = layNow(f), first = net.sites.findIndex((q) => q.id === id), seen = new Set([first]); if (first < 0) return true;
  for (const i of seen) for (const j of net.near[i]!) { if (seen.has(j) || l.side[j] === 'ours') continue; if (l.side[j] === 'theirs' && l.fed[j]) return true; seen.add(j); }
  return false;
}

/** Most of the ground round a place of ours is ours, and joined to our lines: they have to take that first, and the place does not fall before it. */
export function groundIsOurs(plan: FrontPlan, w: War, id: NodeId): boolean { const f = frontIn(plan, w); return f !== null && ringOf(netOf(plan), layNow(f), id) >= WAR.press.ground; }

// ── Whose ground, and who is cut off ────────────────────────────────────────────
const frontIn = (plan: FrontPlan, w: object): Front | null => { const o = (w as Partial<War>).front; return o ? { plan, o, p: placesOf(plan, w as War) } : null; };
export const frontOf = (plan: FrontPlan, w: War): Front | null => frontIn(plan, w);
BY_OUTPOSTS.whose = (plan, w, x, z) => { const f = frontIn(plan, w); if (!f) return null; const g = groundAt(f, x, z); return g === 'held' ? 'nobody' : g; };
BY_OUTPOSTS.cutOff = (plan, w, x, z) => { const f = frontIn(plan, w); return f && cutOffAt(f, x, z); };
