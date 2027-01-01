import { backingOf, copyOutposts, frontOf, gatesOf, homeOf, layNow, outpostNet, siteNo, wantOf, type NodeId } from '@frontier/shared/frontline';
import { beginLine } from '../../packages/shared/src/frontline/outposts/ours/rules.ts';
import { spread } from '../../packages/shared/src/frontline/outposts/mesh/spread.ts';
import { act } from '../../packages/server/src/world/frontline/war/run.ts';
import type { FrontWar } from '../../packages/server/src/world/frontline/war/state.ts';

/** How the front stands when bots get there, and what a leader would take next to shut a place in (frontCampaign.ts). */
const HOUR = 3_600_000;
export const layFor = (f: FrontWar) => layNow(frontOf(f.plan, f.war)!);
/** The front runs elsewhere, and has done so for days: these are ours, with men and our line; theirs stand against them as they mean to, camps and all. Places of ours first (`places`). */
export function stand(f: FrontWar, ours: ReadonlySet<number>, o: { days: number; alert?: number; places?: readonly NodeId[] }): void {
  for (const id of o.places ?? []) { act(f, { t: 'phase', node: id, to: 'front' }); Object.assign(f.war.nodes[id], { growth: 2, garrison: 24, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }); }
  const net = outpostNet(f.plan), now = f.war.now, next = copyOutposts(f.war.front!), long = now - Math.max(2 * HOUR, o.days * 24 * HOUR); next.age = o.days * 24 * HOUR; next.bands = []; delete next.line;
  net.sites.forEach((s, i) => { if (s.post) next.posts[s.post.id] = { by: ours.has(i) ? 'ours' : 'theirs', at: long, men: 0, built: 0, stuff: 0, heat: 0, front: long }; });
  if (o.alert !== undefined) for (const l of Object.values(f.war.lands)) l.alert = o.alert;
  f.war = { ...f.war, front: next }; const l = layFor(f); beginLine(net, next, l.side, now); const alarm = o.alert !== undefined && o.alert >= 30 ? 1 : 0;
  net.sites.forEach((s, i) => { if (!s.post || !l.fed[i]) return; const w = next.posts[s.post.id]!; if (l.camp[i]) w.camp = long; if (!l.front[i]) { delete w.front; w.rear = long; } const q = wantOf(net, next, l, i, alarm, now); w.men = q.men; w.built = q.stage; });
  f.war = { ...f.war, front: copyOutposts(next) };
}
/** All that lies nearer to the portal, on foot, than a place, in its direction; and what we begin with. */
export function towards(f: FrontWar, id: NodeId, short = 560): Set<number> {
  const net = outpostNet(f.plan), home = homeOf(f.plan), n = f.plan.nodes.find((q) => q.id === id)!, { far } = spread(net, [siteNo(net, home.id)], () => true, 1e6), own = far[siteNo(net, id)]! - short, to = Math.atan2(n.x - home.x, n.z - home.z), out = new Set<number>(), l = layFor(f);
  net.sites.forEach((s, i) => { if (!s.post) return; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(s.x - home.x, s.z - home.z) - to), Math.cos(Math.atan2(s.x - home.x, s.z - home.z) - to))); if (l.side[i] === 'ours' || (far[i]! < own && a < 0.75 && Math.hypot(s.x - n.x, s.z - n.z) > short)) out.add(i); }); return out;
}
/** The fewest posts that, once ours, shut a place in: what has to be taken still, posts with many men counting for more, and none our men may not go to. Ford and Fulkerson on the net, every post split in two. */
export function ringFor(f: FrontWar, id: NodeId): number[] {
  const net = outpostNet(f.plan), l = layFor(f), n = net.sites.length, place = siteNo(net, id), { posts } = f.war.front!, gates = new Set(gatesOf(net)), goal = (i: number): boolean => i !== place && ((!net.sites[i]!.post && l.side[i] === 'theirs') || gates.has(i)), cap = (i: number): number => { const p = net.sites[i]!.post; if (i === place || !p || goal(i) || (!l.reach[i] && l.side[i] !== 'ours')) return 1e6; const w = posts[p.id]!; return l.side[i] === 'ours' ? 0 : 3 + (l.camp[i] ? 4 : w.men >= 1 ? 1 : 0); };
  const caps = Array.from({ length: n }, (_, i) => cap(i)), used = new Int32Array(n), flow = new Map<number, number>(), key = (i: number, j: number): number => i * n + j;
  // States: 2i going in at i, 2i+1 coming out of it.
  const reach = (): Int32Array => { const from = new Int32Array(2 * n).fill(-2), list = [2 * place + 1]; from[2 * place + 1] = -1; for (const v of list) { const i = v >> 1, put = (u: number): void => { if (from[u] === -2) { from[u] = v; list.push(u); } }; if (v & 1) { for (const j of net.near[i]!) if (caps[j]! > 0) put(2 * j); if (used[i]! > 0) put(2 * i); } else { if (used[i]! < caps[i]!) put(2 * i + 1); for (const j of net.near[i]!) if ((flow.get(key(j, i)) ?? 0) > 0) put(2 * j + 1); } } return from; };
  for (let k = 0; k < 400; k++) {
    const from = reach(); let end = -1; for (let i = 0; i < n; i++) if (goal(i) && from[2 * i] !== -2) { end = 2 * i; break; } if (end < 0) { const out: number[] = []; for (let i = 0; i < n; i++) if (from[2 * i] !== -2 && from[2 * i + 1] === -2 && !goal(i)) out.push(i); return out; }
    for (let v = end; from[v]! >= 0; v = from[v]!) { const u = from[v]!, i = u >> 1, j = v >> 1; if (i === j) { used[i]! += u & 1 ? -1 : 1; } else if (u & 1) flow.set(key(i, j), (flow.get(key(i, j)) ?? 0) + 1); else flow.set(key(j, i), (flow.get(key(j, i)) ?? 0) - 1); }
  }
  return [];
}
/** Of these the one to go for next: where our ground is next to it, or the first step on the shortest way from our ground to the nearest of them. */
export function nextOfRing(f: FrontWar, all: readonly number[], from: { x: number; z: number }, not: readonly number[] = []): number {
  const ring = all.filter((i) => !not.includes(i));
  const net = outpostNet(f.plan), l = layFor(f), { posts } = f.war.front!, own: number[] = []; net.sites.forEach((s, i) => { if (l.side[i] === 'ours' && l.fed[i]) own.push(i); });
  const touches = ring.filter((i) => net.near[i]!.some((j) => l.side[j] === 'ours' && l.fed[j])), near = (i: number): number => Math.hypot(net.sites[i]!.x - from.x, net.sites[i]!.z - from.z); if (touches.length) return touches.sort((a, b) => near(a) - near(b))[0]!;
  const q = spread(net, own, (i) => net.sites[i]!.post !== null, 1e6, (i) => (l.side[i] === 'ours' ? 0.1 : 1 + (posts[net.sites[i]!.post!.id]?.men ?? 0) * 0.15)), to = [...ring].sort((a, b) => q.far[a]! - q.far[b]!)[0]; if (to === undefined) return -1;
  // The first on the way out from our ground that is neither ours nor held by us: what hangs on nothing is ours already, and standing there joins nothing.
  const taken = (i: number): boolean => { const w = posts[net.sites[i]!.post!.id]; return l.side[i] === 'ours' || w?.held?.by === 'ours'; }; let at = -1; for (let i = to; i >= 0 && !own.includes(i); i = q.next[i]!) if (net.sites[i]!.post && !taken(i)) at = i; return at < 0 || not.includes(at) ? -1 : at;
}
export const isShut = (f: FrontWar, id: NodeId): boolean => backingOf(outpostNet(f.plan), f.war.front!, layFor(f)).shut.has(id);
/** What of ours lies right round the ground a place still has: if one of these goes, the ring may be open. */
export function roundIt(f: FrontWar, id: NodeId): number[] { const net = outpostNet(f.plan), l = layFor(f), seen = new Set([siteNo(net, id)]), out = new Set<number>(); for (const i of seen) for (const j of net.near[i]!) if (l.side[j] === 'theirs') seen.add(j); else if (net.sites[j]!.post) out.add(j); return [...out]; }
/** Our ground reaches it: whoever holds it there can be joined. */
export const touchesUs = (f: FrontWar, i: number): boolean => { const l = layFor(f); return outpostNet(f.plan).near[i]!.some((j) => l.side[j] === 'ours' && l.fed[j]); };
