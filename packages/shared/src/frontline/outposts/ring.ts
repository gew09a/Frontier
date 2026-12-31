import { hashString } from '../../rng.ts';
import { landOf, type LandId } from '../types.ts';
import type { Lay } from './front.ts';
import { warAt, type OutpostsWar } from './state.ts';
import { HEAT, RING } from './tuning.ts';
import type { Net, OutpostDef, Side } from './types.ts';

/** What an outpost of theirs is for: held like all the others; a strong point with more men and works; or one between two of these, with a barricade at most. */
export type Rank = 'held' | 'strong' | 'between';
/** How good a spot is to stand on for whoever wants to stop somebody: what it watches over, and the river, ridge or edge of a wood it lies at. */
export const standing = (p: OutpostDef): number => p.worth + RING.ground[p.lie];

/**
 * The ring round us as they hold it, for every zone by itself. Short: all of it alike. Longer: the best spots are strong points, the others lie between them. And where we have broken in, the
 * line does not simply form at the next node: if there is better ground right behind it, they dig in there and leave only somebody to look out in front of it.
 */
export function ranksOf(net: Net, o: OutpostsWar, side: readonly (Side | null)[], front: readonly boolean[], fed: readonly boolean[]): Rank[] {
  const out = new Array<Rank>(net.sites.length).fill('held'), zones = new Map<LandId, number[]>();
  net.sites.forEach((s, i) => { if (!s.post?.of || !front[i] || !fed[i] || side[i] !== 'theirs') return; const l = landOf(s.post.of), z = zones.get(l); if (z) z.push(i); else zones.set(l, [i]); });
  const value = (i: number): number => { const s = net.sites[i]!, w = warAt(net, o, i)!; return standing(s.post!) + Math.min(3, w.built) * 1.5; };
  for (const row of zones.values()) {
    // Better ground right behind a break.
    const spots = [...row]; for (const i of row) { if (warAt(net, o, i)!.heat < HEAT.calm) continue; const best = net.near[i]!.filter((j) => net.sites[j]!.post && side[j] === 'theirs' && !front[j] && fed[j]).sort((a, b) => value(b) - value(a) || a - b)[0]; if (best !== undefined && value(best) >= value(i) + RING.better && out[best] !== 'strong') { out[best] = 'strong'; spots.push(best); } }
    const far = row.length <= RING.short ? 0 : row.length <= RING.long ? 1 : 2; if (far === 0) { for (const i of row) if (net.near[i]!.some((j) => out[j] === 'strong' && !front[j])) out[i] = 'between'; continue; }
    const taken = new Set<number>(), mark = (i: number): void => { let ring = [i]; for (let k = 0; k < far; k++) { ring = ring.flatMap((j) => net.near[j]!.filter((q) => side[q] === 'theirs')); for (const j of ring) taken.add(j); } };
    for (const i of spots) if (out[i] === 'strong') mark(i);
    for (const { i } of row.map((q) => ({ i: q, v: value(q) })).sort((a, b) => b.v - a.v || a.i - b.i)) { if (out[i] === 'strong') continue; if (taken.has(i)) { out[i] = 'between'; continue; } out[i] = 'strong'; mark(i); }
  }
  return out;
}

/** Along the line from here, node by node, never the same twice; the next one is the one they have not come from. As sites, without the first. */
export function roundFrom(net: Net, l: Pick<Lay, 'side' | 'front' | 'fed'>, from: number): number[] {
  const seen = new Set([from]), out: number[] = []; let at = from;
  for (let k = 0; k < RING.legs; k++) {
    const next = net.near[at]!.filter((j) => net.sites[j]!.post && !seen.has(j) && l.side[j] === 'theirs' && l.front[j] && l.fed[j]); if (!next.length) break;
    // Away from where they have begun, and not every patrol the same way.
    const a = net.sites[from]!, far = (j: number): number => { const s = net.sites[j]!; return Math.abs(s.x - a.x) + Math.abs(s.z - a.z) + (hashString(`${from} ${j}`) % 40); }; next.sort((p, q) => far(q) - far(p) || p - q); at = next[0]!; seen.add(at); out.push(at);
  }
  return out;
}
