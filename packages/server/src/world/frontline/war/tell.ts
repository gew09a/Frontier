import { gist, nodeOf, outpostOf, outpostNet, picketOf, say, whereIs, wireConvoys, wireLands, wireNode, wirePickets, type News, type NodeId, type OutpostId, type War, type WireNode, type WirePicket } from '@frontier/shared/frontline';
import type { PlayerEntity } from '../../../sim/entities.ts';
import { selfOf, type FrontWar } from './state.ts';

/** What people are told: how things stand when they come in, then what has changed, and in words what has happened. People who live here never speak in the chat (docs/FRONTLINE.md). */
export function tellAll(f: FrontWar, p: PlayerEntity): void {
  p.outbox.push({ t: 'front', full: true, nodes: [...f.sites.values()].map((s) => wireNode(f.plan, f.war, s.id)), lands: wireLands(f.war), pickets: wirePickets(f.plan, f.war) }, { t: 'convoys', list: wireConvoys(f.war) });
}
/** What he has done for a place of theirs himself. */
export function tellShare(f: FrontWar, p: PlayerEntity, node: NodeId): void { const h = f.war.nodes[node].shares?.[selfOf(p)]; p.outbox.push({ t: 'share', node, men: h?.[0] ?? 0, goods: h?.[1] ?? 0 }); }
/** Where they are is told again now and then; in between everybody reckons for himself. */
const EVERY_MS = 5000;
export function tellNews(f: FrontWar): void {
  const nodes: WireNode[] = [];
  for (const s of f.sites.values()) { const w = wireNode(f.plan, f.war, s.id), g = gist(w); if (g === s.gist) continue; s.gist = g; s.wire = w; nodes.push(w); }
  // Whether there is a war in a land follows a step after the place that has decided it.
  const lands = wireLands(f.war), modes = lands.map((l) => `${l.mode}${l.won ?? ''}`).join(), pickets: WirePicket[] = [];
  for (const q of wirePickets(f.plan, f.war)) { const text = JSON.stringify(q); if (f.toldPickets.get(q.id) !== text) { f.toldPickets.set(q.id, text); pickets.push(q); } }
  if (nodes.length || pickets.length || modes !== f.toldLands) { f.toldLands = modes; f.tell({ t: 'front', full: false, nodes, lands, ...(pickets.length ? { pickets } : {}) }); }
  const list = wireConvoys(f.war), text = JSON.stringify(list.map((c) => ({ ...c, at: 0 })));
  if (text === f.toldConvoys && (list.length === 0 || f.zone.now < f.sendAt)) return;
  f.toldConvoys = text; f.sendAt = f.zone.now + EVERY_MS;
  f.tell({ t: 'convoys', list });
}
const NEAR_M = 70, POST_R = 30;
/** Nearer than this to the edge of a place, or to a wagon, one is told in big letters. Whoever is further off reads it in small ones, one line in so long; what he misses stands on the map and in the book. */
const HERE_M = 260, WAGON_M = 180, FAR_EVERY_MS = 25_000;
export function sayNews(f: FrontWar, news: readonly News[], was: War): void {
  const { zone, plan } = f;
  for (const n of news) {
    const s = say(plan, n);
    if (!s) continue;
    const post = s.post ? outpostOf(outpostNet(plan), s.post as OutpostId) : s.picket ? picketOf(plan, s.picket) : undefined, node = s.place ? nodeOf(plan, s.place) : post ? { x: post.x, z: post.z, r: 'r' in post ? post.r : POST_R } : null, c = 'convoy' in n ? was.convoys.find((o) => o.id === n.convoy) ?? f.war.convoys.find((o) => o.id === n.convoy) : undefined, road = c ? whereIs(plan, c) : null, goal = 'to' in n && n.t !== 'wagonLost' && n.t !== 'ambush' && n.t !== 'bandOut' ? nodeOf(plan, n.to) : null;
    for (const p of zone.players.values()) {
      const near = (at: { x: number; z: number } | null, m: number): boolean => at !== null && Math.hypot(p.move.x - at.x, p.move.z - at.z) < m;
      if (s.loud === 'near') { if (!node || near(node, node.r + NEAR_M)) p.outbox.push({ t: 'notice', kind: s.bad ? 'siege' : 'info', text: s.text }); continue; }
      const here = near(node, (node?.r ?? 0) + HERE_M) || near(road, WAGON_M) || near(goal, (goal?.r ?? 0) + HERE_M) || (!node && !road && !goal);
      if (here) { p.outbox.push({ t: 'notice', kind: s.bad ? 'siege' : 'zone', text: s.text }); continue; }
      // Of everything that happens far away only what matters to everybody comes at once.
      if (s.loud !== 'all' && zone.now - (f.farAt.get(p.id) ?? -Infinity) < FAR_EVERY_MS) continue;
      f.farAt.set(p.id, zone.now); p.outbox.push({ t: 'notice', kind: 'info', text: s.text });
    }
  }
}
