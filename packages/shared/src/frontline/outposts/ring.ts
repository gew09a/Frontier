import { hashString } from '../../rng.ts';
import { landOf, type LandId } from '../types.ts';
import type { Lay } from './front.ts';
import { RING } from './tuning.ts';
import type { Net, Side } from './types.ts';
export { standing } from './mesh/keys.ts';

/** What an outpost of theirs is for: a camp, on ground that matters (mesh/); a small node of the ring, held; or one that is empty while the ring is long, and that patrols go by. */
export type Rank = 'held' | 'camp' | 'between';
/** The ring round us as they hold it, for every zone by itself. Short: every node of it. Longer: none is empty next to another empty one. */
export function ranksOf(net: Net, side: readonly (Side | null)[], front: readonly boolean[], fed: readonly boolean[], camp: readonly boolean[]): Rank[] {
  const out = new Array<Rank>(net.sites.length).fill('held'), zones = new Map<LandId, number[]>();
  net.sites.forEach((s, i) => { if (camp[i]) out[i] = 'camp'; if (!s.post?.of || !front[i] || !fed[i] || side[i] !== 'theirs') return; const l = landOf(s.post.of), z = zones.get(l); if (z) z.push(i); else zones.set(l, [i]); });
  for (const row of zones.values()) {
    if (row.length <= RING.short) continue; const inRow = new Set(row), worth = (i: number): number => net.sites[i]!.post!.worth;
    // The best ground is held; whoever has somebody beside him on both sides may be left out, the plainest first.
    for (const i of [...row].sort((a, b) => worth(a) - worth(b) || a - b)) if (out[i] === 'held' && !net.sites[i]!.post!.road) { const beside = net.near[i]!.filter((j) => inRow.has(j)); if (beside.length >= 2 && beside.every((j) => out[j] !== 'between')) out[i] = 'between'; }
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
