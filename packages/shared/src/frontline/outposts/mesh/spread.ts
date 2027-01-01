import { hypot } from '../../../exact.ts';
import { homeOf } from '../../theatre.ts';
import type { FrontPlan } from '../../types.ts';
import type { Lay } from '../front.ts';
import { siteNo } from '../net.ts';
import type { Net } from '../types.ts';

/** From several sites at once over the net: who of them is nearest to each site, how far, and which site comes next on the way to him. Metres as the crow flies from node to node, so that a page, which has no ways on foot, finds the same. */
export interface Spread { readonly far: Float64Array; readonly from: Int32Array; readonly next: Int32Array }
const lengths = new WeakMap<Net, Float64Array>();
export function lengthsOf(net: Net): Float64Array { let l = lengths.get(net); if (!l) lengths.set(net, l = Float64Array.from(net.links, (k) => { const a = net.sites[k.a]!, b = net.sites[k.b]!; return hypot(a.x - b.x, a.z - b.z); })); return l; }
/** The heap of whoever is looking for ways just now: never two at a time, so one is enough, and nothing is thrown away. */
let keys = new Float64Array(4096), ids = new Int32Array(4096);
export function spread(net: Net, starts: Iterable<number>, may: (site: number) => boolean, most: number, times?: (site: number) => number): Spread {
  const n = net.sites.length, len = lengthsOf(net), far = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), next = new Int32Array(n).fill(-1), room = n * 2 + net.links.length * 2; if (keys.length < room) { keys = new Float64Array(room); ids = new Int32Array(room); } let size = 0;
  const put = (key: number, id: number): void => { let at = size++; while (at > 0) { const p = (at - 1) >> 1; if (keys[p]! <= key) break; keys[at] = keys[p]!; ids[at] = ids[p]!; at = p; } keys[at] = key; ids[at] = id; };
  const drop = (): void => { const key = keys[--size]!, id = ids[size]!; if (!size) return; let at = 0; for (;;) { let k = at * 2 + 1; if (k >= size) break; if (k + 1 < size && keys[k + 1]! < keys[k]!) k++; if (keys[k]! >= key) break; keys[at] = keys[k]!; ids[at] = ids[k]!; at = k; } keys[at] = key; ids[at] = id; };
  for (const i of starts) { far[i] = 0; from[i] = i; put(0, i); }
  while (size) {
    const m = keys[0]!, i = ids[0]!; drop(); if (m > far[i]!) continue;
    const links = net.of[i]!, near = net.near[i]!; for (let k = 0; k < links.length; k++) { const j = near[k]!; if (!may(j)) continue; const e = m + len[links[k]!]! * (times ? times(j) : 1); if (e > most || e >= far[j]!) continue; far[j] = e; from[j] = from[i]!; next[j] = i; put(e, j); }
  }
  return { far, from, next };
}
/** From whoever it is to this site, in order, both included. */
export function chainTo(s: Pick<Spread, 'from' | 'next'>, site: number): number[] { const out: number[] = []; if (s.from[site]! < 0) return out; for (let i = site; i >= 0; i = s.next[i]!) out.push(i); return out.reverse(); }
/** Everything round a place, and whatever it takes to get there from the portal without going past it: who has all that has shut it in. */
export function ringRound(net: Net, home: number, place: number, from: number, to: number): number[] {
  const at = net.sites[place]!, far = (i: number): number => hypot(net.sites[i]!.x - at.x, net.sites[i]!.z - at.z), ways = spread(net, [home], (i) => net.sites[i]!.post !== null && far(i) > from, 1e6), out = new Set<number>();
  net.sites.forEach((s, i) => { if (s.post && far(i) > from && far(i) < to) for (const j of chainTo(ways, i)) if (net.sites[j]!.post) out.add(j); }); return [...out];
}
/** So many of ours have no way home any more if this one falls. */
export function hangsOn(plan: FrontPlan, net: Net, l: Pick<Lay, 'side' | 'fed'>, i: number): number {
  const home = siteNo(net, homeOf(plan).id), seen = new Set([i]), list: number[] = []; net.sites.forEach((t, j) => { if (j === home || (!t.post && l.side[j] === 'ours')) { seen.add(j); list.push(j); } }); for (const j of list) for (const n of net.near[j]!) if (!seen.has(n) && l.side[n] === 'ours') { seen.add(n); list.push(n); }
  let all = 0; net.sites.forEach((t, j) => { if (t.post && l.side[j] === 'ours' && l.fed[j]) all++; }); return Math.max(0, all - [...seen].filter((j) => net.sites[j]!.post && j !== i).length - 1);
}
