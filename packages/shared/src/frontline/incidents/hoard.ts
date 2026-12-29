import { atan2, cos, hypot, sin } from '../../exact.ts';
import { contHeight } from '../../continent/index.ts';
import { FOOTPRINTS, type Structure, type StructureKind } from '../../frontier/layout.ts';
import { hashString } from '../../rng.ts';
import { topShare } from '../../tops.ts';
import { standing } from '../install.ts';
import { FRONT_WILDS } from '../plan.ts';
import type { WildDef } from '../types.ts';

/**
 * An ancient cache: stones as high as a house, set up by somebody who wanted to be the only one who gets up there. One jumps from each to the
 * next, and what he had lies on the last. Laid out by rule on whatever ground a land has for it, so that every jump is one that feet can do
 * (server test/frontCache.test.ts tries them out): each stone is as high above the one before as RISE says, however the hill lies.
 */
const RISE = 1.42, FIRST = 1.5, /** Air between the edge of one and the edge of the next, metres. */ GAPS = [1.5, 1.9, 2.1, 2.3] as const;
/** All of one kind, and that one level to its very edge: on heaps and boulders one stood in the air beside the highest stone. Each is as wide as it is high. */
const KINDS: readonly StructureKind[] = ['front_drum', 'front_drum', 'front_drum', 'front_drum', 'front_drum'];
export interface Step { kind: StructureKind; x: number; z: number; /** Of its top, and how far one can walk about on it. */ y: number; r: number; s: number }
export interface Hoard { place: string; steps: readonly Step[]; /** On the last one. */ chest: { x: number; y: number; z: number; yaw: number }; clear: { x: number; z: number; r: number } }
const footOf = (kind: StructureKind): { r: number; top: number } => { const f = FOOTPRINTS[kind]; if (f.k !== 'circle') throw new Error(`${kind} is not round`); return { r: f.r, top: f.h * topShare(kind)! }; };
/** One whose top is at `y`, there. */
const stepAt = (kind: StructureKind, x: number, z: number, y: number): Step => { const f = footOf(kind), s = Math.max(0.6, (y - contHeight(x, z)) / f.top); return { kind, x, z, y, r: f.r * s, s }; };

const known = new Map<string, Hoard>();
export function hoardOf(w: WildDef): Hoard {
  const had = known.get(w.id); if (had) return had;
  const n = KINDS.length, base = contHeight(w.x, w.z), steps: Step[] = [stepAt(KINDS[n - 1]!, w.x, w.z, base + FIRST + RISE * (n - 1))];
  // From the last to the first, in a curve round it: which way it turns, the place says.
  const turn = hashString(w.id) % 2 ? 1 : -1; let a = w.yaw + (hashString(`${w.id} way`) % 628) / 100;
  for (let k = n - 2; k >= 0; k--) {
    const next = steps[0]!, y = base + FIRST + RISE * k; let best: Step | null = null, way = a;
    // As near to the curve as the others leave room for; the ground under it says how thick it gets, and that how far away it has to be.
    for (const off of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.7]) {
      const b = a + turn * off; let s = stepAt(KINDS[k]!, next.x, next.z, y);
      for (let i = 0; i < 5; i++) { const d = next.r + s.r + GAPS[k]!; s = stepAt(KINDS[k]!, next.x + sin(b) * d, next.z + cos(b) * d, y); }
      if (best === null) { best = s; way = b; }
      // Nobody gets up by a shorter way.
      if (steps.slice(1).every((o) => hypot(o.x - s.x, o.z - s.z) > o.r + s.r + 2.2)) { best = s; way = b; break; }
    }
    steps.unshift(best!); a = way + turn * 1.05;
  }
  const last = steps.at(-1)!, first = steps[0]!, before = steps.at(-2)!, mid = { x: (last.x + first.x) / 2, z: (last.z + first.z) / 2 };
  const h: Hoard = { place: w.id, steps, chest: { x: last.x, y: last.y, z: last.z, yaw: atan2(before.x - last.x, before.z - last.z) }, clear: { ...mid, r: Math.max(...steps.map((s) => hypot(s.x - mid.x, s.z - mid.z) + s.r)) + 3 } };
  known.set(w.id, h);
  return h;
}
standing('hoards', () => {
  known.clear();
  const all = FRONT_WILDS.filter((w) => w.kind === 'cache').map(hoardOf);
  return { structures: all.flatMap((h) => h.steps.map((s, i): Structure => ({ kind: s.kind, x: s.x, z: s.z, yaw: i * 1.3, s: s.s, seed: hashString(`${h.place} ${i}`) }))), clears: all.map((h) => h.clear) };
});
/** Once a week for everybody: the week as a number, Monday to Sunday by the world's clock. */
export const weekOf = (now: number): number => Math.floor((now / 86_400_000 + 3) / 7);
