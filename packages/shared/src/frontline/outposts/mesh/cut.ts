import { placeOf } from '../../places/types.ts';
import { landOf, type FrontPlan, type NodeDef, type NodeId } from '../../types.ts';
import { setOut, type Round } from '../men.ts';
import { netOf, siteNo } from '../net.ts';
import type { Lay } from '../front.ts';
import { curve, sizeOfZone } from '../pace.ts';
import type { OutpostsWar, OutpostWar } from '../state.ts';
import { MESH } from '../tuning.ts';
import type { OutpostId, SiteId } from '../types.ts';
import { backingOf } from './mesh.ts';
import { ringOfTown, tired, watched } from './ring.ts';
import { breakOut } from './push.ts';
import { nextOf } from './send.ts';
import { chainTo, spread } from './spread.ts';

/** Whoever of theirs has lost his backing, and whoever is cut off. */
const HOUR = 3_600_000, every = (s: Round, ms: number, i: number): boolean => { const off = i * 7919; return Math.floor((s.now + off) / ms) > Math.floor((s.now - s.dt + off) / ms); };
/** What is only true of the one who has it now goes when he goes. */
export function forget(w: OutpostWar): void { delete w.camp; delete w.fallen; delete w.cut; delete w.gives; delete w.dry; delete w.short; }
/** What has become of one of theirs in this step. `left`: nobody is there any more; `goes`: one of the enslaved has dropped his weapon and walks off. */
export type Fate = 'left' | 'starved' | 'goes' | null;

/** Its camp is gone, and no other is near: one after the other goes back. A camp without a town leaves as a whole. */
export function tendDry(s: Round, i: number, w: OutpostWar): Fate {
  const { net, o, l, now } = s, q = MESH.dry, long = now - w.dry!; if (l.camp[i] ? long < q.camp : long < q.holds) return null; if (w.men < 0.5) { delete w.dry; return 'left'; }
  if (!l.camp[i] && !every(s, q.leaves, i)) return null; const { town } = backingOf(net, o, l), men = l.camp[i] ? Math.floor(w.men) : 1, chain = chainTo(town, i).reverse(); if (men < 1 || chain.length < 2) { w.men = Math.max(0, w.men - 1); return null; }
  setOut(s, 'theirs', 'home', i, nextOf(chain), chain.at(-1)!, men, l.camp[i] ? Math.min(w.stuff, 6) : 0); return null;
}
/** Cut off, they go on for so long before the first one leaves: ours as well as theirs. Whoever stands behind a post that has been lost is not gone before anybody can win it back. */
export const holdsOut = (l: Pick<Lay, 'camp'>, i: number, w: Pick<OutpostWar, 'built'>): number => (l.camp[i] ? MESH.cut.camp[Math.min(4, Math.floor(w.built + 0.01)) as 0] : MESH.cut.node);
/** No way over their own ground leads to a place of theirs: they go on for a while, try to get out, and then it is over. The enslaved go; the Vhar do not. */
export function tendCut(s: Round, i: number, w: OutpostWar, here: number): Fate {
  const { net, l, now, dt } = s, q = MESH.cut; delete w.dry;
  // Nobody was there: it is empty ground, and only ours if we stand beside it.
  if (w.men < 0.5 && w.built <= 0 && w.gives === undefined) return here === 0 && net.near[i]!.some((j) => l.side[j] === 'ours') ? 'left' : null;
  w.cut ??= now; const holds = holdsOut(l, i, w), gone = now - w.cut;
  if (gone < holds) { if (w.men >= q.least && q.tries.some((t) => gone >= t * holds && gone - dt < t * holds)) breakOut(s, i, Math.floor(w.men / 2)); return w.men < 0.5 && here === 0 ? 'starved' : null; }
  if (w.men < 0.5) return here === 0 ? 'starved' : null; w.gives ??= Math.max(1, Math.round(w.men)); if (!every(s, q.leaves, i)) return null;
  if (w.men > w.gives - Math.floor((w.gives * q.slaves) / 10) + 0.01) { w.men = Math.max(0, w.men - 1); return 'goes'; }
  // Those who are left do not wait for the end.
  const way = spread(net, [i], () => true, 900, (j) => (l.side[j] === 'ours' ? 1 : 1.2)); let aim = -1; way.far.forEach((m, j) => { if (l.side[j] === 'ours' && net.sites[j]!.post && (aim < 0 || m < way.far[aim]!)) aim = j; });
  const chain = aim < 0 ? [] : chainTo(way, aim), first = chain.findIndex((j) => l.side[j] === 'ours'); if (first < 1) { w.men = Math.max(0, w.men - 1); return null; }
  const path = chain.slice(0, first + 1), men = Math.min(q.last, Math.floor(w.men)); if (men >= 1 && watched(s, path.at(-1)!) === false && tired(s, path.at(-1)!)) return null; if (men < 1) { w.men = 0; return null; } setOut(s, 'theirs', 'take', i, nextOf(path), path.at(-1)!, men).why = 'last'; return null;
}

// ── A town that is shut in ──────────────────────────────────────────────────────
/** Which places are shut in, and what is left in their stores. `ms`: since somebody looked last. Says whose ring has closed or opened. */
export function tendShut(s: Round, ms: number, say: (id: NodeId, shut: boolean) => void): void {
  const { plan, net, o, l, p, now } = s, { shut } = backingOf(net, o, l), food = (o.food ??= {}), all = (o.towns ??= {}), q = MESH.siege;
  for (const d of plan.nodes) {
    if (d.ring === 0 || /* While the banner is fought over nothing of this changes: if it falls they have what they had, and no more. */ p.contested?.(d.id)) continue; if (p.side(d.id) !== 'theirs') { delete food[d.id]; delete all[d.id]; delete o.field?.[d.id]; continue; } const t = all[d.id];
    if (shut.has(d.id)) { const w = (all[d.id] ??= { sallyAt: now }); if (w.cut === undefined) { w.cut = now; w.sallyAt = now + MESH.ring.first; say(d.id, true); } else if (w.open !== undefined) { delete w.open; say(d.id, true); } w.ring = ringOfTown(s, d.id); }
    // Broken open: everybody hears of it at once, and for a while nothing else changes. Whoever closes it again in time has lost nothing.
    else if (t?.cut !== undefined) { if (t.open === undefined) { t.open = now; say(d.id, false); } else if (now - t.open >= q.opens) all[d.id] = { sallyAt: now + MESH.sally.every[1] }; }
    p.mend?.(d.id, ms); const had = food[d.id] ?? 1, now_ = shut.has(d.id) ? had - (ms / (storesOf(d) * HOUR)) * emptiesAt(o, d.ring) : all[d.id]?.cut !== undefined ? had : had + ms / (q.fills * HOUR); if (now_ >= 1) delete food[d.id]; else food[d.id] = Math.max(0, now_);
  }
}
/** So many hours does what a place has in store last with a dozen of us about. */
export const storesOf = (d: NodeDef): number => MESH.siege.hours[placeOf(d)] * MESH.siege.deep[Math.min(d.ring, MESH.siege.deep.length - 1)]! * sizeOfZone(landOf(d.id));
/** So many times as fast as with a dozen of us about do the stores of a town that is shut in go down just now; `ring`: how deep in the land it lies. */
export const emptiesAt = (o: Pick<OutpostsWar, 'crowd'>, ring: number): number => Math.max(MESH.siege.least[Math.min(ring, MESH.siege.least.length - 1)]!, curve(o.crowd ?? 0, MESH.siege.about, MESH.siege.goes));
/** How far it has come with a place that is shut in: 0 it is not; 1 no more columns; 2 whoever is missing there comes back more and more slowly; 3 nobody does. */
export function siegeStep(o: OutpostsWar | undefined, id: NodeId): 0 | 1 | 2 | 3 { if (o?.towns?.[id]?.cut === undefined) return 0; const left = o.food?.[id] ?? 1; return left > MESH.siege.steps[0] ? 1 : left > MESH.siege.steps[1] ? 2 : 3; }
/** So many times as long does it take there until somebody who is missing comes back. */
export const slowAt = (o: OutpostsWar | undefined, id: NodeId): number => { const k = siegeStep(o, id); return k ? MESH.siege.slow[(k - 1) as 0] : 1; };
/** From one of theirs that is cut off to the nearest ground of ours, as sites: the way of whoever walks off. */
export function chainOut(plan: FrontPlan, o: OutpostsWar, id: OutpostId): SiteId[] { const net = netOf(plan), i = siteNo(net, id), ours = (j: number): boolean => { const p = net.sites[j]!.post; return p !== null && o.posts[p.id]!.by === 'ours'; }, q = spread(net, [i], () => true, 900); let to = -1; q.far.forEach((m, j) => { if (ours(j) && (to < 0 || m < q.far[to]!)) to = j; }); return to < 0 ? [] : chainTo(q, to).map((j) => net.sites[j]!.id); }
