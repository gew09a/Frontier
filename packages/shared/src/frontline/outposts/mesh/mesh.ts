import { hypot } from '../../../exact.ts';
import { LAID_EXITS } from '../../laid.ts';
import type { NodeId } from '../../types.ts';
import type { Lay } from '../front.ts';
import type { OutpostsWar } from '../state.ts';
import { warAt } from '../state.ts';
import { MESH } from '../tuning.ts';
import type { Net, Side } from '../types.ts';
import { isKey } from './keys.ts';
import { spread, type Spread } from './spread.ts';

/**
 * Who hangs on whom. A small node is backed by the nearest camp, or place, to which it can get over their own ground; a camp by the nearest place, and by the next one if that has nobody to spare; a
 * place by the others and by the roads out of the zone. Nothing of it is written down: it follows from who has what, so whatever loses its backing finds another, if there is one within reach.
 */
type Sides = readonly (Side | null)[];
/** Which of the good spots are camps just now: those that lie near enough behind their front, or in it. */
export function campsOf(net: Net, side: Sides, front: readonly boolean[]): boolean[] {
  const rim: number[] = []; front.forEach((f, i) => { if (f && side[i] === 'theirs') rim.push(i); }); const { far } = spread(net, rim, (j) => side[j] === 'theirs', MESH.camp.depth);
  return net.sites.map((s, i) => s.post !== null && side[i] === 'theirs' && far[i]! < Infinity && isKey(net, i));
}
/** What hangs together over their own ground, by number; -1: not theirs. */
export function partsOf(net: Net, side: Sides): Int32Array {
  const part = new Int32Array(side.length).fill(-1); let n = 0; for (let s = 0; s < side.length; s++) { if (side[s] !== 'theirs' || part[s]! >= 0) continue; const list = [s]; part[s] = n; for (const i of list) for (const j of net.near[i]!) if (side[j] === 'theirs' && part[j]! < 0) { part[j] = n; list.push(j); } n++; }
  return part;
}
/** Where the roads out of the zone go through its border: the nearest site; the road along the coast begins far beyond the last of them. */
const gates = new WeakMap<Net, readonly number[]>(), GATE_M = 1400;
export function gatesOf(net: Net): readonly number[] { let g = gates.get(net); if (!g) gates.set(net, g = LAID_EXITS.flatMap((e) => { let best = -1, m = GATE_M; net.sites.forEach((s, i) => { const d = hypot(s.x - e.x, s.z - e.z); if (s.post && d < m) { m = d; best = i; } }); return best < 0 ? [] : [best]; })); return g; }

export interface Backing {
  /** Of every small node of theirs: which camp or place sends it its men, and the way from there; of a camp: itself. */ readonly by: Spread;
  /** The same from the places alone: for camps, and for whoever goes home. */ readonly town: Spread;
  readonly part: Int32Array; /** Places of theirs that are shut in: no way over their own ground leads to another one or to a road out of the zone. */ readonly shut: ReadonlySet<NodeId>;
}
/** What follows from who has what alone, and so is the same for a long time. */
const firm = new WeakMap<Sides, Pick<Backing, 'town' | 'part' | 'shut'> & { readonly places: readonly number[] }>();
function firmOf(net: Net, side: Sides): NonNullable<ReturnType<typeof firm.get>> {
  const had = firm.get(side); if (had) return had; const places: number[] = []; net.sites.forEach((s, i) => { if (!s.post && side[i] === 'theirs') places.push(i); });
  const part = partsOf(net, side), many = new Map<number, number>(); for (const i of places) many.set(part[i]!, (many.get(part[i]!) ?? 0) + 1); const out = new Set(gatesOf(net).map((i) => part[i]!));
  const f = { places, part, town: spread(net, places, (j) => side[j] === 'theirs', 1e6), shut: new Set(places.flatMap((i) => (many.get(part[i]!) === 1 && !out.has(part[i]!) ? [net.sites[i]!.id as NodeId] : []))) }; firm.set(side, f); return f;
}
const known = new WeakMap<Lay, { o: OutpostsWar; b: Backing }>();
export function backingOf(net: Net, o: OutpostsWar, l: Lay): Backing {
  const had = known.get(l); if (had && had.o === o) return had.b; const { places, part, town, shut } = firmOf(net, l.side), from: number[] = [];
  net.sites.forEach((s, i) => { if (s.post && l.camp[i] && l.fed[i] && l.side[i] === 'theirs' && (warAt(net, o, i)?.men ?? 0) >= MESH.camp.least - 0.5) from.push(i); });
  const near = spread(net, [...from, ...places], (j) => l.side[j] === 'theirs', Math.max(MESH.camp.reach, MESH.camp.place));
  // Those of a place may lie a little further out than those of a camp.
  near.from.forEach((k, i) => { if (k >= 0 && near.far[i]! > (net.sites[k]!.post ? MESH.camp.reach : MESH.camp.place)) { near.from[i] = -1; near.next[i] = -1; near.far[i] = Infinity; } });
  const b: Backing = { by: near, town, part, shut }; known.set(l, { o, b }); return b;
}
/** Which small nodes a camp or a place backs; and who backs one: its site, or -1. */
export const backed = (b: Backing, l: Pick<Lay, 'front' | 'side' | 'camp'>, by: number): number[] => { const out: number[] = []; b.by.from.forEach((k, i) => { if (k === by && i !== by && l.front[i] && !l.camp[i] && l.side[i] === 'theirs') out.push(i); }); return out; };
