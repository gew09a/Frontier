import { between } from '../dice.ts';
import { isOurs, type NodeWar } from '../state.ts';
import { idsOf, landDef, nodeOf } from '../theatre.ts';
import { WAR, growthOf } from '../tuning.ts';
import { landOf, type LandId, type NodeId } from '../types.ts';
import { DAY, farAt, ringOf, spend, total, type Step } from './step.ts';
import { drift, eatsAt, roomAt, supply } from './wagons.ts';

/** A place of ours. What we hold costs: food and arrows for whoever lives and stands there, all of it carried, and the further from the portal the more. */
export const garrisonOf = (ring: number, n: Pick<NodeWar, 'growth' | 'plots'>): number => (ring === 0 ? WAR.garrison.portal : n.growth * WAR.garrison.perGrowth) + ((n.plots.barracks ?? 0) >= 1 ? WAR.garrison.barracks : 0);
/** Somebody is there. */
const seenIn = (s: Step, land: LandId): boolean => landDef(s.plan, land).nodes.some((n) => (s.a.near?.[n.id] ?? 0) > 0);

export function ours(s: Step, id: NodeId, n: NodeWar): void {
  const { w, now, dt, plan } = s, d = nodeOf(plan, id), most = garrisonOf(d.ring, n), home = d.ring === 0;
  if (total(n.goods) < roomAt(plan, n, id)) n.goods[d.good] = (n.goods[d.good] ?? 0) + ((home ? WAR.goods.through : WAR.goods.own) * dt) / DAY;
  const need = (eatsAt(plan, n, id) * dt) / DAY, had = total(n.goods), fed = spend(n.goods, need);
  if (!fed) { if (had > 0) spend(n.goods, had); if (n.hungry === undefined) { n.hungry = now; s.news.push({ t: 'hungry', node: id }); } } else if (n.hungry !== undefined && total(n.goods) >= 10) delete n.hungry;
  // Whoever is hungry goes home, one after the other; whoever is missing comes when there is something for him to eat.
  if (n.hungry !== undefined) { const least = most * WAR.garrison.hungry; if (n.garrison > least) n.garrison = Math.max(least, n.garrison - dt / WAR.garrison.leaves); }
  else if (n.garrison < most) { const k = Math.min(most - n.garrison, dt / WAR.garrison.each); if (home || spend(n.goods, k * 0.5)) n.garrison += k; }
  else if (n.garrison > most) n.garrison = Math.max(most, n.garrison - dt / WAR.garrison.each);
  build(s, id, n, dt);
  // How far the war is from here.
  const far = farAt(s, id);
  if (far >= 2) { n.calmSince ??= now; if (n.phase === 'front' && now - n.calmSince >= WAR.calm) { n.phase = 'pacified'; n.since = now; s.news.push({ t: 'pacified', node: id }); } }
  else { n.calmSince = null; if (n.phase === 'pacified') { n.phase = 'front'; n.since = now; s.news.push({ t: 'front', node: id, fresh: false }); } }
  const quiet = w.lands[landOf(id)]!.mode === 'rest' && !seenIn(s, landOf(id));
  if (quiet) drift(s, id, n);
  if (w.online > 0 && now >= n.supplyAt) { n.supplyAt = now + between(w, WAR.supply.least, WAR.supply.most); supply(s, id, n, quiet); }
}
export function build(s: Step, id: NodeId, n: NodeWar, ms: number): void {
  const next = WAR.order.find((k) => (n.plots[k] ?? 0) < 1);
  if (next) {
    const p = WAR.plots[next], was = n.plots[next] ?? 0, by = Math.min(1 - was, ms / p.ms);
    // Nobody builds with what they will want to eat tomorrow.
    if (p.goods > 0 && total(n.goods) - by * p.goods < eatsAt(s.plan, n, id) * 0.25) return;
    if (!spend(n.goods, by * p.goods)) return;
    n.plots[next] = was + by > 0.9999 ? 1 : was + by;
    if (n.plots[next] === 1) s.news.push({ t: 'built', node: id, plot: next });
  }
  const land = ringOf(s, id) === 0 ? idsOf(s.plan).filter((o) => isOurs(s.w.nodes[o])).length - 1 : Infinity, ripe = growthOf(n.plots, !next && n.growth >= 2 && land >= WAR.portal.stone && total(n.goods) >= WAR.stone.goods * 1.4 && s.now - n.ownSince >= WAR.stone.after), g = Math.max(n.growth, ripe) as NodeWar['growth'];
  if (g > n.growth) { if (g === 3) spend(n.goods, WAR.stone.goods); n.growth = g; s.news.push({ t: 'grown', node: id, growth: g }); }
}
