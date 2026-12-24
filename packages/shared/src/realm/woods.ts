import { growthDef } from '../continent/growth.ts';
import type { ScatterKind, ScatterProp } from '../frontier/layout.ts';
import { reachIn, type Outline } from './outline.ts';

/**
 * What the wood is made of in one particular place. The country as a whole has its trees from the lie of the land; a place
 * with a name has its own on top of that, or fourteen places stand in the same wood. Where a tree stands does not change,
 * only which one it is, and some of them are not there at all: whoever keeps sheep has long since cut them down.
 */
export interface Wood {
  /** Share of the trees that are left, 0 to 1. */
  keep: number;
  /** What takes their place, with its odds and the size it has here. */
  kinds: readonly (readonly [kind: ScatterKind, odds: number, size?: number])[];
}
export const WOODS: Readonly<Record<string, Wood>> = {
  'hollowdown:long_hedges': { keep: 0.6, kinds: [['hawthorn', 5, 1.1], ['appletree', 2], ['fieldelm', 2]] },
  // Wind, grass, and now and then a thorn that has had enough of both.
  'hollowdown:sheepwalks': { keep: 0.2, kinds: [['hawthorn', 6, 1.2], ['fieldelm', 1, 1.1], ['boulder', 2, 0.8]] },
  'hollowdown:white_ewe': { keep: 0.26, kinds: [['hawthorn', 4, 1.15], ['menhir', 1, 0.8], ['boulder', 2, 0.7]] },
  'hollowdown:nine_aunts': { keep: 0.42, kinds: [['birch', 5, 0.9], ['rowan', 3, 1.05], ['menhir', 1, 0.7]] },
  'hollowdown:wether_tor': { keep: 0.5, kinds: [['tor', 3, 0.9], ['stormpine', 4, 0.95], ['rowan', 2], ['boulder', 3]] },
  'hollowdown:millrace': { keep: 0.6, kinds: [['poplar', 6, 0.95], ['willow', 3, 0.9]] },
  'hollowdown:osiers': { keep: 0.8, kinds: [['willow', 7, 0.85], ['birch', 2, 0.8]] },
  'hollowdown:gallows_rise': { keep: 0.5, kinds: [['deadtree', 4, 1.5], ['snag', 2, 0.8], ['beech', 2, 0.9]] },
  'hollowdown:barge_graves': { keep: 0.4, kinds: [['willow', 4, 0.8], ['snag', 2, 0.6], ['log', 1]] },
  'hollowdown:pennyfield': { keep: 0.5, kinds: [['poplar', 4, 0.9], ['beech', 2, 0.85], ['deadtree', 1, 1.3]] },
  'hollowdown:old_bed': { keep: 0.45, kinds: [['willow', 4, 0.8], ['birch', 3, 0.85], ['snag', 1, 0.6]] },
  // Beeches like the piers of a nave, which is where the monks had it from.
  'hollowdown:abbey_water': { keep: 0.85, kinds: [['beech', 7], ['oak', 1, 0.9]] },
  'hollowdown:home_farms': { keep: 0.45, kinds: [['appletree', 5, 1.1], ['chestnut', 2, 0.85], ['fieldelm', 2]] },
  'hollowdown:prize_field': { keep: 0.5, kinds: [['chestnut', 5, 0.9], ['fieldelm', 2], ['appletree', 2]] },
};
/** From where to where the wood of the country turns into the wood of the place, seen from its middle: 1 is the edge. */
const OWN = 0.72, EDGE = 1.12, sums = new Map<Wood, number>();

/** The tree that stands there in this place: another one, the same, or none. */
export function treeOf(t: ScatterProp, id: string, outline: Outline): ScatterProp | null {
  const w = WOODS[id]; if (!w) return t;
  const r = reachIn(outline, t.x, t.z); if (r >= EDGE) return t;
  // Three dice from the seed the tree has anyway.
  const a = ((t.seed * 7919) % 4093) / 4093, b = ((t.seed * 104729) % 4091) / 4091, c = ((t.seed * 1299709) % 4079) / 4079;
  if (r > OWN && c > 1 - (r - OWN) / (EDGE - OWN)) return t;
  if (a > w.keep) return null;
  let sum = sums.get(w); if (sum === undefined) sums.set(w, sum = w.kinds.reduce((n, k) => n + k[1], 0));
  let roll = b * sum; const [kind, , size = 1] = w.kinds.find((k) => (roll -= k[1]) <= 0) ?? w.kinds[0]!, d = growthDef(kind), s = size * Math.max(0.8, Math.min(1.25, t.s)) * (0.9 + c * 0.2);
  return { ...t, kind, s, r: d.r * s, h: d.h * s };
}
