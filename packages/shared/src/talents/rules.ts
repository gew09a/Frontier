import { MOST_POINTS } from '../frontline/gear/firsts.ts';
import { AT_HOME } from '../which.ts';
import { MAX_LEVEL } from '../constants.ts';
import { rankFromLevel, type Known } from '../data/training.ts';
import type { ClassId } from '../data/types.ts';
import { NO_TALENTS, talentMods } from './mods.ts';
import { TALENTS, TREES, type TalentInTree } from './trees/index.ts';
import type { Build, Role, Talents, TreeDef } from './types.ts';

/** One point per level from here on. In the second world every `level` in here is how many points somebody has had out of what he has done for the first time (frontline/gear/firsts.ts). */
export const FIRST_TALENT_LEVEL = AT_HOME ? 5 : 1;
/** Points in the tree that open its next row. */
export const POINTS_PER_ROW = 5;

export const talentPoints = (level: number): number => (AT_HOME ? Math.max(0, Math.min(level, MAX_LEVEL) - FIRST_TALENT_LEVEL + 1) : Math.max(0, Math.min(level, MOST_POINTS)));
export const rankIn = (t: Talents, id: string): number => (Object.hasOwn(t, id) ? t[id]! : 0);
export function pointsSpent(t: Talents): number { let n = 0; for (const id in t) n += t[id]!; return n; }
/** In one tree; `above`: only in the rows above this one. */
export function pointsIn(tree: TreeDef, t: Talents, above = Infinity): number {
  let n = 0;
  for (const d of tree.talents) if (d.row < above) n += rankIn(t, d.id);
  return n;
}
/** The tree somebody has put most into, or null while they have not begun. */
export function mainTree(classId: ClassId, t: Talents): TreeDef | null {
  let best: TreeDef | null = null, most = 0;
  for (const tree of TREES[classId]) { const n = pointsIn(tree, t); if (n > most) { most = n; best = tree; } }
  return best;
}

/** What a party has in them. Whoever has learned nothing yet strikes. */
export const roleOf = (classId: ClassId, t: Talents): Role => mainTree(classId, t)?.role ?? 'damage';

export type SpendRefusal = 'unknown' | 'full' | 'points' | 'row' | 'needs';
/** What stands in the way of one more point here, or null. */
export function spendRefusal(classId: ClassId, level: number, t: Talents, id: string): SpendRefusal | null {
  const def = TALENTS[id];
  if (!def || def.tree.classId !== classId) return 'unknown';
  if (rankIn(t, id) >= def.max) return 'full';
  if (pointsIn(def.tree, t, def.row) < def.row * POINTS_PER_ROW) return 'row';
  if (def.needs && rankIn(t, def.needs) < TALENTS[def.needs]!.max) return 'needs';
  return pointsSpent(t) >= talentPoints(level) ? 'points' : null;
}
export const canSpend = (classId: ClassId, level: number, t: Talents, id: string): boolean => spendRefusal(classId, level, t, id) === null;
export const withPoint = (t: Talents, id: string, n = 1): Talents => { const r = rankIn(t, id) + n, { [id]: _, ...rest } = t as Record<string, number>; return r > 0 ? { ...rest, [id]: r } : rest; };

/**
 * What is wrong with a whole set of talents, or null. The order in which they were taken does not
 * matter: if every row is paid for by the rows above it, there is an order in which it could have been.
 */
export function buildProblem(classId: ClassId, level: number, t: Talents): string | null {
  for (const [id, rank] of Object.entries(t)) {
    const def = Object.hasOwn(TALENTS, id) ? TALENTS[id] : undefined;
    if (!def || def.tree.classId !== classId) return `${id}: no such talent for a ${classId}`;
    if (!Number.isInteger(rank) || rank < 1 || rank > def.max) return `${id}: rank ${rank} of ${def.max}`;
    if (pointsIn(def.tree, t, def.row) < def.row * POINTS_PER_ROW) return `${id}: its row is not open`;
    if (def.needs && rankIn(t, def.needs) < TALENTS[def.needs]!.max) return `${id}: needs ${def.needs}`;
  }
  const spent = pointsSpent(t), have = talentPoints(level);
  return spent > have ? `${spent} points spent, ${have} earned` : null;
}
/** One point less, if what is left still stands. For the preview: nothing has been learned yet. */
export function canTakeBack(classId: ClassId, level: number, t: Talents, id: string): boolean {
  return rankIn(t, id) > 0 && buildProblem(classId, level, withPoint(t, id, -1)) === null;
}
/** `next` keeps everything `now` has. Points are never taken back without a trainer. */
export const onlyAdds = (now: Talents, next: Talents): boolean => Object.entries(now).every(([id, rank]) => rankIn(next, id) >= rank);

export function sameTalents(a: Talents, b: Talents): boolean { return a === b || (Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([id, r]) => b[id] === r)); }

/** What a trainer asks for making all of it undone. */
export const respecCost = (level: number): number => (!AT_HOME || level < FIRST_TALENT_LEVEL ? 0 : Math.round(12 * level ** 1.5));

/** Everything somebody can do: what they were taught, and what comes from talents. The latter grows by itself. */
export function knownWith(taught: Known, level: number, talents: Talents): Known {
  const { grants } = talentMods(talents);
  if (grants.length === 0) return taught;
  const rank = rankFromLevel(level);
  return { ...taught, ...Object.fromEntries(grants.map((a) => [a, rank])) };
}
export const plainBuild = (classId: ClassId, known: Known, talents: Talents = NO_TALENTS): Build => ({ classId, known, talents });

/**
 * A sensible way through a tree, for bots, tests and the dev command: from the top, whatever the
 * tree needs for its last talent first, then the rest of each row. `points` may exceed what the tree holds.
 */
export function fillTree(tree: TreeDef, points: number, from: Talents = NO_TALENTS): Talents {
  let t = from, left = points;
  const must = new Set<string>();
  for (const d of tree.talents) if (d.row === lastRow(tree) || teachesSomething(d)) for (let x: TalentInTree | undefined = TALENTS[d.id]; x; x = x.needs ? TALENTS[x.needs] : undefined) must.add(x.id);
  const order = [...tree.talents].sort((a, b) => a.row - b.row || Number(must.has(b.id)) - Number(must.has(a.id)) || b.max - a.max || a.col - b.col);
  const can = (id: string): boolean => { const why = spendRefusal(tree.classId, MAX_LEVEL, t, id); return why === null; };
  // First what is needed, going down as soon as the next row opens; whatever is left over fills the gaps from the top.
  for (let row = 0; row <= lastRow(tree) && left > 0; row++) {
    const mine = order.filter((d) => d.row === row);
    const target = (row + 1) * POINTS_PER_ROW;
    for (const d of mine) while (left > 0 && (must.has(d.id) || pointsIn(tree, t) < target) && can(d.id)) { t = withPoint(t, d.id); left--; }
    for (const d of order) while (left > 0 && row < lastRow(tree) && d.row <= row && pointsIn(tree, t) < target && can(d.id)) { t = withPoint(t, d.id); left--; }
  }
  for (const d of order) while (left > 0 && can(d.id)) { t = withPoint(t, d.id); left--; }
  return t;
}
const lastRow = (tree: TreeDef): number => tree.talents.reduce((n, d) => Math.max(n, d.row), 0);
const teachesSomething = (d: { mods(rank: number): readonly { t: string }[] }): boolean => d.mods(1).some((m) => m.t === 'grant');
