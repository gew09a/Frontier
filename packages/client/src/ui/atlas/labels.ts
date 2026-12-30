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

/** Where each name goes, in the order given; null: no room. `also`: other things nothing may lie on. */
export function setNames(tags: readonly Tag[], also: readonly Rect[] = []): (Spot | null)[] {
  const out: (Spot | null)[] = tags.map(() => null), taken: Rect[] = [...also], marks = tags.map((t): Rect => ({ x0: t.x - t.r, y0: t.y - t.r, x1: t.x + t.r, y1: t.y + t.r }));
  for (const i of tags.map((_, n) => n).sort((a, b) => tags[b]!.rank - tags[a]!.rank || a - b)) {
    const t = tags[i]!; if (t.w <= 0) continue;
    let best: Spot | null = null, least = Infinity;
    for (const s of spots(t)) {
      const box = at(t, s); let bad = 0;
      for (const q of taken) bad += over(box, q);
      // Another's mark under it hides more than half a letter of another name.
      for (const [n, q] of marks.entries()) if (n !== i) bad += over(box, q) * 1.5;
      if (bad < least) { least = bad; best = s; } if (bad === 0) break;
    }
    if (!best || (least > 0 && !t.must)) continue;
    out[i] = best; taken.push(at(t, best));
  }
  return out;
}
