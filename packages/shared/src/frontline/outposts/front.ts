import { besides } from './net.ts';
import { homely as homelyOf, isHushed } from './first.ts';
import { campsOf } from './mesh/mesh.ts';
import { theirWant } from './mesh/want.ts';
import { ranksOf, type Rank } from './ring.ts';
import { sideOf, warAt, type OutpostsWar, type Places } from './state.ts';
import { HEAT, MEN, POST } from './tuning.ts';
import type { Net, Side } from './types.ts';

/** What follows from who has what: who stands at the front, who can be reached by his own people, how far one builds there, and who is wanted where. Pure questions, all of the net at once. */
export interface Lay {
  /** Of every site: whose it is. */ readonly side: readonly (Side | null)[];
  /** It has a neighbour that is not its own, or their ground meets. */ readonly front: readonly boolean[];
  /** Theirs: a way over ground of theirs leads to a place of theirs. Ours: to the portal or a place of ours. */ readonly fed: readonly boolean[];
  /** Our men can get there to stay: no town of theirs lies in between. */ readonly reach: readonly boolean[];
  /** Behind their line, for whoever comes from the portal: 0 ours or open ground, 1 the first row of theirs, 2 and more behind it. */ readonly deep: readonly number[];
  /** Theirs: a camp, on ground that matters and near enough to the front (mesh/mesh.ts). */ readonly camp: readonly boolean[];
  /** What theirs are for in the ring round us (ring.ts). */ readonly rank: readonly Rank[];
}
const last = new WeakMap<Net, { key: string; lay: Lay }[]>();
/** All of it follows from who has what, and that seldom changes: the last few answers are kept. */
export function layOf(net: Net, o: OutpostsWar, p: Pick<Places, 'side' | 'reach'>, home: number): Lay {
  const side = net.sites.map((_, i) => sideOf(net, o, p, i)); let key = p.reach ? `${home}r` : `${home}`; for (let i = 0; i < side.length; i++) key += side[i] === 'ours' ? '1' : side[i] === 'theirs' ? '2' : '0';
  let had = last.get(net); if (!had) last.set(net, had = []); const same = had.find((q) => q.key === key); if (same) return same.lay; const lay = work(net, side, p, home); had.unshift({ key, lay }); if (had.length > 3) had.pop(); return lay;
}
function work(net: Net, side: readonly (Side | null)[], p: Pick<Places, 'side' | 'reach'>, home: number): Lay {
  const n = net.sites.length, next = (i: number): readonly number[] => net.near[i]!;
  const touch = besides(net), front = side.map((s, i) => s !== null && (next(i).some((j) => side[j] !== s) || touch[i]!.some((j) => side[j] !== s && side[j] !== null))), fed = new Array<boolean>(n).fill(false), list: number[] = [];
  // Round the portal it is ours whatever happens.
  const round = homelyOf(net, home), homely = net.sites.map((s, i) => side[i] === 'ours' && s.post !== null && round.has(i));
  net.sites.forEach((s, i) => { if ((!s.post && side[i] !== null) || homely[i]) { fed[i] = true; list.push(i); } });
  for (const i of list) for (const j of next(i)) if (!fed[j] && side[j] === side[i]) { fed[j] = true; list.push(j); }
  const deep = new Array<number>(n).fill(Infinity), way = [home]; deep[home] = 0; net.sites.forEach((s, i) => { /* A place of ours is ours, with a way back to it or without. */ if (i !== home && (homely[i] || (s.post === null && side[i] === 'ours'))) { deep[i] = 0; way.push(i); } });
  // First all one gets to without passing one of theirs, then row after row of theirs.
  for (const i of way) for (const j of next(i)) if (deep[j] === Infinity && side[j] !== 'theirs') { deep[j] = 0; way.push(j); }
  for (let row = way; row.length;) { const then: number[] = []; for (const i of row) for (const j of next(i)) if (deep[j] === Infinity) { deep[j] = deep[i]! + 1; then.push(j); } row = then; }
  const to = p.reach?.(), reach = net.sites.map((s) => !to || !s.post || s.post.of === null || to.has(s.post.of));
  const camp = campsOf(net, side, front); return { side, front, fed, deep, reach, camp, rank: ranksOf(net, side, front, fed, camp) };
}
/** Theirs, sticking out into ground that is no longer theirs, with one way back at most: they do not wait there until they are cut off, but take it apart and go. A crossing they hold. */
export function yields(net: Net, o: OutpostsWar, l: Lay, i: number): boolean {
  const w = warAt(net, o, i), post = net.sites[i]!.post; if (!w || !post || l.side[i] !== 'theirs' || w.heat < HEAT.hot || post.worth >= POST.watchWorth || l.camp[i]) return false;
  let own = 0, other = 0; for (const j of net.near[i]!) if (l.side[j] === 'theirs') own++; else other++; return own <= 1 && other >= 3;
}

/** How far they mean to build there, and with how many. It goes by how long it has stood at the front, and by what happens there. `alarm`: 0 to 3, how seriously the whole land takes us; `much`: so many times as many of theirs (pace.ts). */
export function wantOf(net: Net, o: OutpostsWar, l: Lay, i: number, alarm: number, now: number, much = 1): { stage: number; men: number } {
  const w = warAt(net, o, i), post = net.sites[i]!.post, side = l.side[i]; if (!w || !post || !side) return { stage: 0, men: 0 };
  if (side === 'theirs') return theirWant(net, o, l, i, alarm, now, much);
  if (!l.front[i]) return post.worth < POST.watchWorth || !post.road ? { stage: 0, men: 0 } : w.built >= 3.9 ? { stage: 4, men: POST.fort } : { stage: 1, men: POST.watch };
  const hot = w.heat >= HEAT.hot, calm = w.heat < HEAT.calm && !hot, after = hot ? POST.after.hot : POST.after.calm, long = (now - (w.front ?? now)) * (hot && alarm >= 2 ? 1.6 : 1);
  if (calm && w.built < 1.5 && isHushed(net, i)) return { stage: 0, men: 0 };
  let stage = 1; while (stage < 4 && long >= after[stage + 1]!) stage++; stage = Math.max(stage, Math.floor(w.built + 0.01)); return { stage, men: POST.men.ours[stage]! };
}
/** How much it matters that somebody, or a wagon, is sent there: what has happened there, how many of the others look at it, how few they are; then the lie of the land, what stands there already, and what lies right behind it. */
export function weightOf(net: Net, o: OutpostsWar, l: Lay, i: number, want: number): number {
  const w = warAt(net, o, i)!, post = net.sites[i]!.post!, side = l.side[i]; let v = post.worth * 0.3 + (post.road ? 1 : 0) + w.heat * 5 + (want ? Math.max(0, 1 - w.men / want) * 6 : 0) + Math.min(3, w.built) * 0.7;
  for (const j of net.near[i]!) { const s = l.side[j]; if (s !== side) v += (warAt(net, o, j)?.men ?? 9) >= 0.5 ? 1.2 : 0.4; else if (net.sites[j]!.post === null) v += 2; }
  return v;
}

/** Ways on foot to a site from everywhere at once: how many metres each has to go, which site comes next on the way there, and all of them that get there, the nearest first. */
export interface Ways { readonly far: Float64Array; readonly next: Int32Array; readonly order: readonly number[] }
/** Over one's own ground, or with `through` over that of the others too, where it takes longer. A few hundred sites: whoever is nearest is simply looked for. */
export function waysTo(net: Net, l: Lay, side: Side, to: number, length: (link: number) => number, through?: (site: number) => number): Ways {
  const n = net.sites.length, far = new Float64Array(n).fill(Infinity), next = new Int32Array(n).fill(-1), order: number[] = [], shut = new Uint8Array(n), keys: number[] = [], ids: number[] = [], less = (a: number, i: number, b: number, j: number): boolean => a < b || (a === b && i < j);
  const put = (key: number, id: number): void => { let at = keys.length; keys.push(key); ids.push(id); while (at > 0) { const p = (at - 1) >> 1; if (!less(key, id, keys[p]!, ids[p]!)) break; keys[at] = keys[p]!; ids[at] = ids[p]!; at = p; } keys[at] = key; ids[at] = id; };
  const drop = (): void => { const key = keys.pop()!, id = ids.pop()!, size = keys.length; if (!size) return; let at = 0; for (;;) { let k = at * 2 + 1; if (k >= size) break; if (k + 1 < size && less(keys[k + 1]!, ids[k + 1]!, keys[k]!, ids[k]!)) k++; if (!less(keys[k]!, ids[k]!, key, id)) break; keys[at] = keys[k]!; ids[at] = ids[k]!; at = k; } keys[at] = key; ids[at] = id; };
  far[to] = 0; put(0, to);
  while (keys.length) {
    const m = keys[0]!, i = ids[0]!; drop(); if (shut[i] || m > far[i]!) continue; shut[i] = 1; if (m > MEN.far) break; order.push(i); const links = net.of[i]!, near = net.near[i]!;
    for (let k = 0; k < links.length; k++) { const j = near[k]!, own = l.side[j] === side; if (shut[j] || (!own && !through)) continue; const e = m + length(links[k]!) * (own ? 1 : through!(j)); if (e < far[j]!) { far[j] = e; next[j] = i; put(e, j); } }
  }
  return { far, next, order };
}
