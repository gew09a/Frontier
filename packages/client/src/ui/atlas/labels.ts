/** Names on a map: each beside its mark, none over another, and those that find no room are left out until one comes closer. */
export interface Tag { /** Of its mark. */ readonly x: number; readonly y: number; /** Half the width of the mark. */ readonly r: number; readonly w: number; readonly h: number; /** Greater comes first. */ readonly rank: number; /** Has to be there, whatever it lies on. */ readonly must?: boolean; /** Asked first. */ readonly side?: Side }
export type Side = 'right' | 'left' | 'below' | 'above';
export interface Spot { readonly side: Side; readonly dx: number; readonly dy: number }
export interface Rect { x0: number; y0: number; x1: number; y1: number }
const GAP = 4, AIR = 2;
const spots = (t: Tag): Spot[] => ([
  { side: 'right', dx: t.r + GAP, dy: -t.h / 2 }, { side: 'left', dx: -t.r - GAP - t.w, dy: -t.h / 2 },
  { side: 'below', dx: -t.w / 2, dy: t.r + GAP - 2 }, { side: 'above', dx: -t.w / 2, dy: -t.r - GAP - t.h + 2 },
] satisfies Spot[]).sort((a, b) => Number(b.side === t.side) - Number(a.side === t.side));
const at = (t: Tag, s: Spot): Rect => ({ x0: t.x + s.dx, y0: t.y + s.dy, x1: t.x + s.dx + t.w, y1: t.y + s.dy + t.h });
export const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + AIR) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + AIR);

/** A line under so much of a name, and it is the better for not being there. */
const CROSSED = 0.34;
/** Where each name goes, in the order given; null: no room. `also`: other things nothing may lie on. `lines`: points along whatever a name should not run into, px apart from each other: roads, the front. */
export function setNames(tags: readonly Tag[], also: readonly Rect[] = [], lines: readonly (readonly [x: number, y: number])[] = [], apart = 1): (Spot | null)[] {
  const out: (Spot | null)[] = tags.map(() => null), taken: Rect[] = [...also], marks = tags.map((t): Rect => ({ x0: t.x - t.r, y0: t.y - t.r, x1: t.x + t.r, y1: t.y + t.r }));
  for (const i of tags.map((_, n) => n).sort((a, b) => tags[b]!.rank - tags[a]!.rank || a - b)) {
    const t = tags[i]!; if (t.w <= 0) continue;
    let best: Spot | null = null, least = Infinity, hard = 0, crossed = 0;
    for (const s of spots(t)) {
      const box = at(t, s); let bad = 0;
      for (const q of taken) bad += over(box, q);
      // Another's mark under it hides more than half a letter of another name.
      for (const [n, q] of marks.entries()) if (n !== i) bad += over(box, q) * 1.5;
      let on = 0; for (const [x, y] of lines) if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) on++;
      const all = bad + (on * apart * t.h) / 3; if (all < least) { least = all; best = s; hard = bad; crossed = (on * apart) / t.w; } if (all === 0) break;
    }
    if (!best || (!t.must && (hard > 0 || crossed > CROSSED))) continue;
    out[i] = best; taken.push(at(t, best));
  }
  return out;
}
