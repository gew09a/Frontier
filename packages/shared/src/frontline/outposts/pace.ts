import { placeOf } from '../places/types.ts';
import { landOf, type LandId, type NodeId } from '../types.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan } from '../types.ts';
import type { Lay } from './front.ts';
import type { OutpostsWar, Places } from './state.ts';
import { PACE } from './tuning.ts';
import type { Net, Side } from './types.ts';

const DAY = 24 * 3_600_000;

/** How they answer, by how much of a zone we have and how many of us are on (tuning.ts, `PACE`, is where one turns it). Reckoned once a step. */
export interface Answer {
  /** Outposts of ours there, of all. */ readonly share: number; /** At their posts at the front so many times as many men; so many times as many come for one of ours. */ readonly men: number; readonly come: number;
  /** So many times as often. */ readonly rate: number; /** At once so many more. */ readonly more: number; /** How well they are led and armed at least, 0 to 3. */ readonly tier: number; /** Men in an hour from further inland. */ readonly fresh: number;
  /** How much faster we are pushing than the zone lets us (`surgeOf`): so many more men, and so many more who come, only where the pushes are (`surgeAt`). */ readonly surge: number;
}
/** A line through a few points: between two of them straight, beyond the ends as at the ends. */
export function curve(x: number, xs: readonly number[], ys: readonly number[]): number { if (x <= xs[0]!) return ys[0]!; for (let i = 1; i < xs.length; i++) if (x <= xs[i]!) return ys[i - 1]! + ((ys[i]! - ys[i - 1]!) * (x - xs[i - 1]!)) / (xs[i]! - xs[i - 1]!); return ys[ys.length - 1]!; }
export const sizeOfZone = (land: LandId): number => PACE.zones[land] ?? 1;
/** `surge`: how much faster we are pushing than the zone lets us (`surgeOf`). */
export function pressAnswer(land: LandId, share: number, on: number, surge = 0): Answer {
  const k = sizeOfZone(land), q = PACE.answer, u = PACE.surge, at = (ys: readonly number[]): number => curve(share, q.share, ys), crowd = (on / PACE.crowd.per) * at(q.crowd);
  return { share, men: at(q.men), come: at(q.come) * Math.sqrt(k), rate: (at(q.often) + crowd) * k * (1 + surge * u.often), more: Math.floor(crowd + surge * u.more), tier: Math.min(3, Math.floor(at(q.tier) + surge * u.tier + 1e-6)), fresh: (at(q.fresh) + on * PACE.crowd.fresh * at(q.crowd) + surge * u.fresh) * k, surge };
}
/** Where we push more of them show up: what we have gained within a day, against what a zone gives away in a day before anybody further inland gets up for it. 0: no more than that. */
export function surgeOf(o: Pick<OutpostsWar, 'tide'>, own: number, all: number): number { const t = o.tide?.day; if (!t?.length) return 0; const u = PACE.surge, gained = own - t[0]! - (t.length < 25 ? u.first * all : 0); return Math.max(0, Math.min(u.most, gained / (u.day * all) - 1)); }
/** Of every zone. `side`: whose each site is. */
export function answersFor(net: Net, side: readonly (Side | null)[], on: number, o?: Pick<OutpostsWar, 'tide'>): Record<LandId, Answer> {
  const all: Record<LandId, number> = {}, own: Record<LandId, number> = {}, out: Record<LandId, Answer> = {}; net.sites.forEach((s, i) => { const l = s.post?.of && landOf(s.post.of); if (!l) return; all[l] = (all[l] ?? 0) + 1; if (side[i] === 'ours') own[l] = (own[l] ?? 0) + 1; });
  const mine = Object.values(own).reduce((m, n) => m + n, 0), surge = o ? surgeOf(o, mine, Object.values(all).reduce((m, n) => m + n, 0)) : 0;
  for (const l in all) out[l] = pressAnswer(l, (own[l] ?? 0) / all[l]!, on, surge); return out;
}
const CALM: Answer = { share: 0, men: 1, come: 1, rate: 1, more: 0, tier: 0, fresh: 0, surge: 0 };
/** Where a push is felt (push/field.ts, 0 to about 1.3) what shows up because of our pace shows up there: so many times as much. */
export const surgeAt = (a: Pick<Answer, 'surge'>, felt: number, what: 'men' | 'come'): number => 1 + a.surge * PACE.surge[what] * Math.min(1, felt / PACE.surge.felt);
export const answerAt = (net: Net, all: Readonly<Record<LandId, Answer>>, site: number): Answer => { const s = net.sites[site]!, l = s.post ? s.post.of && landOf(s.post.of) : landOf(s.id as NodeId); return (l && all[l]) || CALM; };

/** Our army digs in round a place it has just taken, and goes on from there only after so long: whether a place still waits for that, and for how many ms. */
export const restsAt = (w: { readonly now: number; readonly nodes: Readonly<Record<NodeId, { readonly ownSince: number }>> }, plan: FrontPlan, id: NodeId): number => (id === homeOf(plan).id ? 0 : Math.max(0, PACE.march.after * sizeOfZone(landOf(id)) - (w.now - w.nodes[id].ownSince)));
/**
 * How far our men go: to outposts in the ground of a place that is ours, and of one next to such a place by road, once they have dug in there (`rests`). A place that
 * somebody has stormed beyond that stands alone with its garrison. Beyond that no wagon gets through past the towns in between: whoever takes an
 * outpost there holds it alone, for as long as he likes, and nobody joins it to our lines. So the war goes from town to town, and nobody walks past one.
 */
export function reachOf(plan: FrontPlan, side: Places['side'], rests: (id: NodeId) => boolean = () => false): ReadonlySet<NodeId> {
  const home = homeOf(plan).id, out = new Set<NodeId>([home]), on = (id: NodeId): boolean => id === home || (side(id) === 'ours' && !rests(id));
  for (const n of plan.nodes) if (on(n.id)) out.add(n.id); for (const w of plan.ways) { if (on(w.a)) out.add(w.b); if (on(w.b)) out.add(w.a); } return out;
}

// ── Towns go hungry ─────────────────────────────────────────────────────────────
/** Of the outposts in the ground of a place: so many are ours, and joined to our lines. */
export function ringOf(net: Net, l: Pick<Lay, 'side' | 'fed'>, id: NodeId): number { let all = 0, own = 0; net.sites.forEach((s, i) => { if (s.post?.of !== id) return; all++; if (l.side[i] === 'ours' && l.fed[i]) own++; }); return all ? own / all : 1; }
/** Of the men a place is made for so many are still there: all of them with full stores, about a third with none. What storms and sieges read (war/theirs.ts). */
export const fedShare = (o: OutpostsWar | undefined, id: NodeId): number => (o?.food?.[id] === undefined ? 1 : strengthOf(o, id) / PACE.siege.full);
/** So many times as many men stand in it as in one that has nothing left to eat. */
export const strengthOf = (o: OutpostsWar, id: NodeId): number => 1 + (PACE.siege.full - 1) * (o.food?.[id] ?? 1);

// ── What a night may cost ───────────────────────────────────────────────────────
/** How many outposts were ours at every full hour of the last day, the oldest first. */
export interface Tide { day: number[]; at: number }
const HOUR = 3_600_000;
export function ebb(o: OutpostsWar, now: number, own: number): void { const t = o.tide ??= { day: [own], at: now }; while (now - t.at >= HOUR) { t.at += HOUR; t.day.push(own); if (t.day.length > 25) t.day.shift(); } }
/** It has gone back as far as it may: a small share of what the last day has brought, and `least` posts more. Then nobody of theirs sets out any more for what none of us defends, and nobody of ours runs off. `about`: those that are being attacked just now, and may be lost as well. */
export function atFloor(o: OutpostsWar, own: number, about: number): boolean { const day = o.tide?.day ?? [own], most = Math.max(own, ...day); return own - about <= most - PACE.night.share * (most - Math.min(most, day[0]!)) - PACE.night.least; }
