import { hypot } from '../../../exact.ts';
import { homeOf } from '../../theatre.ts';
import type { NodeId } from '../../types.ts';
import { isKey } from '../mesh/keys.ts';
import { spread } from '../mesh/spread.ts';
import type { Round } from '../men.ts';
import { siteNo } from '../net.ts';
import { curve } from '../pace.ts';
import { warAt, type OutpostsWar, type Push } from '../state.ts';
import type { Net, OutpostId, Side } from '../types.ts';
import { PUSH } from './tuning.ts';

/**
 * Where we are pushing. What one of us has taken lately leaves a weight at its spot that fades; where enough of it lies together, and enough of us are there, it is a push, with a strength, a tip, and what
 * it threatens. Looked at once in a while; what follows from it for each site stands in field.ts.
 */
export interface Lately { readonly i: number; /** 1 when it has just been taken, 0.5 after `PUSH.half`. */ readonly v: number }
export function latelyTaken(net: Net, o: OutpostsWar, side: readonly (Side | null)[], now: number): Lately[] {
  const out: Lately[] = []; net.sites.forEach((_, i) => { const w = warAt(net, o, i); if (w?.won === undefined) return; if (side[i] === 'theirs') return; const v = 0.5 ** ((now - w.won) / PUSH.half); if (v >= PUSH.least) out.push({ i, v }); }); return out;
}
const round = (v: number, by: number): number => Math.round(v * by) / by;

/** `near`: how many of us are at which outpost. `dt`: since somebody looked last. */
export function seePushes(s: Round, near: Readonly<Partial<Record<OutpostId, number>>> | undefined, dt: number): void {
  const { net, o, l, now, plan } = s, q = PUSH, [whole_, apart] = q.together, had = o.pushes ?? [], lately = latelyTaken(net, o, l.side, now), at = (i: number): { readonly x: number; readonly z: number } => net.sites[i]!; if (!lately.length) { delete o.pushes; return; }
  const left = new Set(lately), out: Push[] = [], taken = new Set<number>(), close = (a: number, b: { readonly x: number; readonly z: number }): number => hypot(at(a).x - b.x, at(a).z - b.z), here = Object.entries(near ?? {}).map(([id, n]) => ({ i: siteNo(net, id as OutpostId), n: n ?? 0 })).filter((p) => p.i >= 0 && p.n > 0);
  while (out.length < q.most && left.size) {
    // The spot round which most of it lies.
    let best: Lately | null = null, mass = 0; for (const a of left) { let m = 0; for (const b of left) m += b.v * Math.max(0, Math.min(1, (apart - close(a.i, at(b.i))) / (apart - whole_))); if (m > mass) { mass = m; best = a; } } if (!best || mass * q.counts.at(-1)! < q.ends) break;
    const mine = [...left].filter((b) => close(b.i, at(best.i)) < apart), sum = mine.reduce((m, b) => m + b.v, 0), x = mine.reduce((m, b) => m + at(b.i).x * b.v, 0) / sum, z = mine.reduce((m, b) => m + at(b.i).z * b.v, 0) / sum; for (const b of mine) left.delete(b);
    // The same one as before, a little further on by now.
    const was = had.filter((p) => !taken.has(p.id) && hypot(p.x - x, p.z - z) < apart).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0]; if (was) taken.add(was.id);
    const fresh = mine.filter((b) => b.v >= 0.25), now_ = here.reduce((m, p) => m + (fresh.some((b) => close(b.i, at(p.i)) < q.hears) ? p.n : 0), 0), fades = 0.5 ** (dt / q.stays), people = Math.max(now_, (was?.people ?? 0) * fades), knot = Math.max((was?.knot ?? 0) * fades, ...here.filter((p) => fresh.some((b) => close(b.i, at(p.i)) < q.hears)).map((p) => p.n)), home = homeOf(plan), out_ = (b: Lately): number => close(b.i, home) * (0.7 + 0.3 * b.v);
    const edge = fresh.filter((b) => net.near[b.i]!.some((j) => l.side[j] === 'theirs')), tip = (edge.length ? edge : mine).reduce((a, b) => (out_(b) > out_(a) ? b : a)).i,
      much = mass * curve(people, q.people, q.counts), force = curve(much, q.much, q.force); if (much < (was ? q.ends : q.from)) continue;
    out.push({ id: was?.id ?? o.ids++, since: was?.since ?? now, x: Math.round(x), z: Math.round(z), tip: net.sites[tip]!.id as OutpostId, mass: round(mass, 100), people: round(people, 10), knot: round(knot, 10), force: round(force, 100), ...ahead(s, (edge.length ? edge : mine).map((b) => b.i), tip, x, z), ...(was?.nextAt !== undefined ? { nextAt: was.nextAt } : {}), ...(was?.party ? { party: was.party } : {}), ...(was?.rounds ? { rounds: was.rounds } : {}) });
  }
  // What they have is the same for all of it: the larger one gets more than its share.
  const whole = out.reduce((m, p) => m + p.force, 0), squares = out.reduce((m, p) => m + p.force * p.force, 0); if (whole > q.sum) for (const [k, p] of out.entries()) out[k] = { ...p, force: round(Math.min(p.force, (q.sum * p.force * p.force) / squares), 100) };
  if (out.length) o.pushes = out; else delete o.pushes;
}
/** What lies before it, over their ground from wherever we touch that: the next camps and spots worth one, one more behind the first of them; and the town. What lies further on counts as nearer than what lies to the side. */
function ahead(s: Round, edge: readonly number[], tip: number, x: number, z: number): Pick<Push, 'ahead' | 'town'> {
  const { net, l, plan } = s, q = PUSH.ahead, home = homeOf(plan), t = net.sites[tip]!, dx = t.x - home.x + (t.x - x), dz = t.z - home.z + (t.z - z), len = hypot(dx, dz) || 1, { far } = spread(net, edge, (j) => l.side[j] === 'theirs' && l.fed[j]!, 4000);
  const long = (i: number): number => { const p = net.sites[i]!, m = hypot(p.x - t.x, p.z - t.z) || 1, cos = ((p.x - t.x) * dx + (p.z - t.z) * dz) / (m * len); return far[i]! * (1.35 - 0.35 * cos); };
  const keys: { i: number; m: number }[] = []; let town: NodeId | null = null, least = Infinity; net.sites.forEach((p, i) => { if (!(far[i]! < Infinity) || far[i] === 0) return; const m = long(i); if (!p.post) { if (m < least) { least = m; town = p.id as NodeId; } } else if (far[i]! <= q.reach && isKey(net, i)) keys.push({ i, m }); });
  keys.sort((a, b) => a.m - b.m || a.i - b.i); const first = keys.slice(0, q.most), out = (i: number): number => hypot(net.sites[i]!.x - home.x, net.sites[i]!.z - home.z), next = first[0] && keys.slice(q.most).find((k) => out(k.i) > out(first[0]!.i) + q.behind);
  return { ahead: [...first, ...(next ? [next] : [])].map((k) => net.sites[k.i]!.id as OutpostId), town };
}
