import { areaOf } from '../land.ts';
import type { EdgeKind, FloorPiece, Pt } from '../types.ts';

/**
 * Rooms that have grown and not been drawn with a ruler: any outline, cut into the convex pieces a floor is made of.
 * What stands along a side is said by the corner that side begins at, as everywhere, and holds for the outline as one writes it down.
 */
type Cut = readonly number[];
const cross = (a: Pt, b: Pt, c: Pt): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const holds = (a: Pt, b: Pt, c: Pt, p: Pt): boolean => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;

function convexCuts(s: readonly Pt[]): Cut[] {
  const left = s.map((_, i) => i), cuts: number[][] = [];
  while (left.length > 3) {
    const k = left.findIndex((_, i) => { const a = left[(i + left.length - 1) % left.length]!, b = left[i]!, c = left[(i + 1) % left.length]!; return cross(s[a]!, s[b]!, s[c]!) > 1e-6 && left.every((q) => q === a || q === b || q === c || !holds(s[a]!, s[b]!, s[c]!, s[q]!)); });
    if (k < 0) throw new Error('an outline that crosses itself');
    cuts.push([left[(k + left.length - 1) % left.length]!, left[k]!, left[(k + 1) % left.length]!]); left.splice(k, 1);
  }
  cuts.push(left);
  // Put together again whatever stays convex: the fewer pieces, the fewer lines for nothing.
  for (let again = true; again;) {
    again = false;
    for (let p = 0; p < cuts.length && !again; p++) for (let q = p + 1; q < cuts.length && !again; q++) for (let i = 0; i < cuts[p]!.length && !again; i++) {
      const a = cuts[p]!, b = cuts[q]!, u = a[i]!, v = a[(i + 1) % a.length]!, j = b.findIndex((x, n) => x === v && b[(n + 1) % b.length] === u);
      if (j < 0) continue;
      const one = [...a.slice(i + 1), ...a.slice(0, i + 1)], two = [...b.slice(j + 1), ...b.slice(0, j + 1)], both = [...one, ...two.slice(1, -1)];
      if (both.every((_, n) => cross(s[both[n]!]!, s[both[(n + 1) % both.length]!]!, s[both[(n + 2) % both.length]!]!) > -1e-6)) { cuts[p] = both; cuts.splice(q, 1); again = true; }
    }
  }
  return cuts;
}

/** A floor of any outline. */
export function grown(room: string, outline: readonly Pt[], y: number, more: Omit<FloorPiece, 'room' | 'shape' | 'y'> = {}): FloorPiece[] {
  const turned = areaOf(outline) < 0, n = outline.length, s = turned ? [...outline].reverse() : outline, { sides, ...rest } = more;
  /** What stands from corner i to the next one, if those two were neighbours in the outline. */
  const kind = (i: number, j: number): EdgeKind | undefined => ((i + 1) % n !== j ? undefined : sides?.[turned ? (2 * n - 2 - i) % n : i]);
  return convexCuts(s).map((cut) => {
    const own = Object.fromEntries(cut.flatMap((i, k) => { const q = kind(i, cut[(k + 1) % cut.length]!); return q ? [[k, q]] : []; }));
    return { room, shape: cut.map((i) => s[i]!), y, ...rest, ...(Object.keys(own).length ? { sides: own } : {}) };
  });
}
/** Heights that change from one end to the other. */
export const falling = (from: Pt, to: Pt, y: number): Pick<FloorPiece, 'ramp'> => ({ ramp: { from, to, y } });
