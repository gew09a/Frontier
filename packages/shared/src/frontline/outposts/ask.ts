import { hypot } from '../../exact.ts';
import { homeOf } from '../theatre.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { EARLY } from './hushed.ts';
import { layOf, type Lay } from './front.ts';
import { netOf, siteAt, siteNo } from './net.ts';
import type { OutpostsWar, Places } from './state.ts';
import type { Net, OutpostDef, OutpostId, Side } from './types.ts';

/** What anybody else may ask of the front: whose ground a spot is, whether one is cut off there, and where the next outpost is. Whoever only asks needs nothing else of this folder. */
export interface Front { readonly plan: FrontPlan; readonly o: OutpostsWar; readonly p: Places }
const known = new WeakMap<OutpostsWar, Lay>();
/** A state is replaced and never written into once it has been handed out, so this is reckoned once for each. */
export function layNow(f: Front): Lay { let l = known.get(f.o); if (!l) { const net = netOf(f.plan); known.set(f.o, l = layOf(net, f.o, f.p, siteNo(net, homeOf(f.plan).id))); } return l; }
/** `held`: taken, and not joined to anybody's ground yet. */
export function groundAt(f: Front, x: number, z: number): Side | 'held' | 'nobody' { const i = siteAt(f.plan, x, z); if (i < 0) return 'nobody'; const net = netOf(f.plan), post = net.sites[i]!.post; return layNow(f).side[i] ?? (post && f.o.posts[post.id]?.held ? 'held' : 'nobody'); }
/** Behind their line: further in than the first row of theirs, or on ground of ours, or held by us, to which no way leads from the portal but through theirs. */
export function cutOffAt(f: Front, x: number, z: number): boolean { if (EARLY.some((q) => hypot(q.x - x, q.z - z) < q.r)) return false; const i = siteAt(f.plan, x, z); return i >= 0 && layNow(f).deep[i]! > 1; }
/** Held by us, and no soldier of ours can join it: our men do not go so far before a place nearer to it is ours (`reachOf`), or theirs still sit between it and our ground. Null: nothing is in the way. */
export function whyAlone(f: Front, id: OutpostId): 'far' | 'between' | null {
  const net = netOf(f.plan), i = siteNo(net, id); return i < 0 ? null : aloneAt(net, layNow(f), i);
}
export const aloneAt = (net: Net, l: Lay, i: number): 'far' | 'between' | null => (!l.reach[i] ? 'far' : net.near[i]!.some((j) => l.side[j] === 'ours' && l.fed[j]) ? null : 'between');
/** None of our soldiers comes as far as an outpost because there is fighting over the place of ours from which they would; that place. Null: it is not that. */
export function fightFor(plan: FrontPlan, p: Pick<Places, 'side'>, of: NodeId | null): NodeId | null { if (of === null) return null; const next = plan.ways.flatMap((w) => (w.a === of ? [w.b] : w.b === of ? [w.a] : [])); return [of, ...next].find((id) => p.side(id) === null) ?? null; }
/** The nearest outpost or place of a side, as the crow flies; `manned`: only where somebody is. */
export function nextSite(f: Front, x: number, z: number, side: Side, manned = false): { id: OutpostId | NodeId; x: number; z: number; far: number; men: number } | null {
  const net = netOf(f.plan), l = layNow(f); let best: ReturnType<typeof nextSite> = null;
  net.sites.forEach((s, i) => { if (l.side[i] !== side) return; const far = hypot(s.x - x, s.z - z); if (best && far >= best.far) return; const men = s.post ? f.o.posts[s.post.id]!.men : f.p.men(s.id as NodeId); if (manned && men < 0.5) return; best = { id: s.id, x: s.x, z: s.z, far, men }; });
  return best;
}
/** The place of theirs an outpost stands before: that of its ground, and in the portal's own ground the nearest. */
export function placeBefore(plan: FrontPlan, d: OutpostDef): NodeId { const own = plan.nodes.find((n) => n.id === d.of); if (own && own.ring > 0) return own.id; let best = own?.id ?? plan.nodes[0]!.id, m = Infinity; for (const n of plan.nodes) { const q = hypot(n.x - d.x, n.z - d.z); if (n.ring > 0 && q < m) { m = q; best = n.id; } } return best; }
/** How many live at a place, and how many of them it could send away. */
export const menOf = (f: Front, place: NodeId): { all: number; spare: number } => ({ all: f.p.men(place), spare: Math.max(0, Math.floor(f.p.spare(place))) });
