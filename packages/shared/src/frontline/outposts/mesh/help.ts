import { placeOf } from '../../places/types.ts';
import type { NodeId } from '../../types.ts';
import type { Round } from '../men.ts';
import { siteNo } from '../net.ts';
import type { Band } from '../state.ts';
import type { OutpostsAround } from '../step.ts';
import { MESH } from '../tuning.ts';
import { backingOf } from './mesh.ts';
import { canGive } from './send.ts';
import { chainTo, spread } from './spread.ts';

/**
 * A town of theirs that is being stormed gets help as long as it is open: on foot, over their own ground, out of those who lie ready round it, out of the camps near it and the next towns. As many as it takes for how many of us
 * are there, and each of them is missing where he has come from. Whoever holds the ring, or the ways in, has them before him on the road instead of at his back in the streets. What they do there: `helped` in war/theirs.ts.
 */
export function helpTowns(s: Round, a: OutpostsAround): void {
  const { net, o, l, p, plan } = s, q = MESH.help; if (!p.stormed) return;
  for (const d of plan.nodes) {
    const us = d.ring > 0 && p.side(d.id) === 'theirs' ? p.stormed(d.id) : 0; if (us <= 0 || backingOf(net, o, l).shut.has(d.id)) continue;
    const to = siteNo(net, d.id), part = d.ring === 1 && placeOf(d) === 'post' ? q.first : 1, men = Math.max(q.party[0], Math.min(q.party[1], Math.round((us * part) / q.per))), road = o.bands.reduce((m, b) => m + (b.why === 'help' && b.via.at(-1) === d.id ? b.men : 0), 0), due = road + (o.stopped?.[d.id] ?? []).reduce((m, h) => m + (s.now - h.at < q.stops ? h.men : 0), 0); /* No more than find a place to stand, and one party that sets out before it is needed: what has been taken of it stays taken, and the less is left the fewer come. */ let lack = Math.round(Math.min(us * q.each * part - due, (p.room?.(d.id) ?? Infinity) + men - road)); if (lack < q.party[0]) continue;
    const way = spread(net, [to], (j) => l.side[j] === 'theirs' && (l.fed[j] === true || !net.sites[j]!.post), q.far), near: number[] = [], off: number[] = []; way.far.forEach((m, i) => { if (!(m < Infinity) || i === to) return; const post = net.sites[i]!.post; if (post && m > NEAR_M[0] && m < NEAR_M[1]) near.push(i); if (!post || l.camp[i]) off.push(i); }); off.sort((x, y) => way.far[x]! - way.far[y]! || x - y);
    const go = (from: number, home: NodeId | null, n: number): void => {
      const chain = chainTo(way, from).reverse().map((i) => net.sites[i]!.id), b: Band = { id: o.ids++, side: 'theirs', job: 'home', why: 'help', men: n, came: n, load: 0, home: home ?? chain[0]!, from: chain[0]!, via: chain.slice(1), at: 0 };
      const camp = home === null ? o.posts[chain[0]! as `o${number}`] : undefined; if (camp) camp.men -= n; else if (home === d.id) p.call?.(d.id, n); else p.move(chain[0]! as NodeId, -n); o.bands.push(b); lack -= n;
    };
    // First those who lie ready round it, from every side; then the camps and the next towns, the nearest first.
    const ready = Math.floor(p.ready?.(d.id) ?? 0); if (ready >= q.party[0] && near.length) go(near[(o.ids * 7) % near.length]!, d.id, Math.min(men, ready, Math.max(lack, q.party[0])));
    let sent = 0; for (const k of off) { if (lack < q.party[0] || sent >= 2) break; const can = canGive(s, k, true); if (can < q.party[0]) continue; go(k, net.sites[k]!.post ? null : (net.sites[k]!.id as NodeId), Math.min(men, can, Math.max(lack, q.party[0]))); sent++; }
    const first = o.helped?.[d.id]; (o.helped ??= {})[d.id] = s.now; if (first === undefined || s.now - first > AGAIN_MS) a.news.push({ t: 'helpComes', node: d.id });
  }
}
/** So far from its walls do those set out who lie ready round a place. */
const NEAR_M = [150, 620] as const, /** It is said again when nobody has come for so long. */ AGAIN_MS = 15 * 60_000;
