import { POINTS_PER_ROW, TALENTS, canTakeBack, pointsIn, pointsSpent, rankIn, spendRefusal, talentPoints, withPoint, type ClassId, type SpendRefusal, type TalentDef, type Talents, type TreeDef } from '@frontier/shared';

/** What a talent looks like in the preview. */
export type NodeLook = 'locked' | 'open' | 'some' | 'full';
export interface NodeView { readonly rank: number; readonly max: number; readonly look: NodeLook; /** Points put in since the last time it was confirmed. */ readonly fresh: number; readonly why: SpendRefusal | null }

export function nodeView(classId: ClassId, level: number, draft: Talents, learned: Talents, d: TalentDef): NodeView {
  const rank = rankIn(draft, d.id), why = spendRefusal(classId, level, draft, d.id);
  // Without a point left nothing is open, but what one could have reached should not look as if it were barred.
  const look: NodeLook = rank >= d.max ? 'full' : rank > 0 ? 'some' : why === null || why === 'points' ? 'open' : 'locked';
  return { rank, max: d.max, look, fresh: rank - rankIn(learned, d.id), why };
}

/** Why not, in words. */
export function refusalText(d: TalentDef & { tree: TreeDef }, why: SpendRefusal, draft: Talents): string | null {
  switch (why) {
    case 'row': return `Needs ${d.row * POINTS_PER_ROW} points in ${d.tree.name} above it. You have ${pointsIn(d.tree, draft, d.row)}`;
    case 'needs': { const n = TALENTS[d.needs!]!; return `Needs ${n.name}${n.max > 1 ? `, all ${n.max} points` : ''}`; }
    case 'points': return 'You have no points left';
    default: return null;
  }
}

/** One point more, or null if the rules say no. */
export const spend = (classId: ClassId, level: number, draft: Talents, id: string): Talents | null => (spendRefusal(classId, level, draft, id) === null ? withPoint(draft, id) : null);
/** One point less, but never below what has been learned. */
export const unspend = (classId: ClassId, level: number, draft: Talents, learned: Talents, id: string): Talents | null =>
  (rankIn(draft, id) > rankIn(learned, id) && canTakeBack(classId, level, draft, id) ? withPoint(draft, id, -1) : null);
export const pointsLeft = (level: number, draft: Talents): number => talentPoints(level) - pointsSpent(draft);

/** Where the arrow keys lead: the nearest talent in that direction, also across to the next tree. */
export function neighbour(trees: readonly TreeDef[], from: string, dx: number, dy: number): string | null {
  const here = TALENTS[from];
  if (!here) return null;
  const at = (d: TalentDef, t: TreeDef) => ({ x: trees.indexOf(t) * 4 + d.col, y: d.row }), me = at(here, here.tree);
  let best: string | null = null, least = Infinity;
  for (const t of trees) for (const d of t.talents) {
    const p = at(d, t), ax = p.x - me.x, ay = p.y - me.y, along = ax * dx + ay * dy, across = Math.abs(ax * dy) + Math.abs(ay * dx);
    // Up and down stay in their tree.
    if (along <= 0 || (dy !== 0 && t !== here.tree)) continue;
    const cost = along + across * 2.2;
    if (cost < least) { least = cost; best = d.id; }
  }
  return best;
}
