import { CLASS_IDS } from '../data/classes.ts';
import type { ClassId } from '../data/types.ts';
import { TREES } from '../talents/trees/index.ts';
import type { TreeId } from '../talents/types.ts';

/**
 * What somebody fights as on the Proving Ground: a class, the tree his points go into, how good his gear is and how much he has
 * learned. There are no levels in it, as everywhere in The Crossing.
 */
export interface Kit { readonly classId: ClassId; readonly tree: TreeId; /** 100 is crude gear, 170 the best there is. */ readonly power: number; /** 1: what everybody begins with. 10: every lesson. 16 and more: every talent point as well. */ readonly rank: number }
/** How good a bot is. `best` is for measuring: no person reacts like that. */
export type BotSkill = 'new' | 'good' | 'best';
export const BOT_SKILLS: readonly BotSkill[] = ['new', 'good', 'best'];
/** Who stands in for the n-th of each side when nobody has taken his place. */
export type LineUp = readonly [readonly Kit[], readonly Kit[]];

export const POWER = { least: 100, most: 170, step: 10 } as const;
export const RANK = { least: 1, most: 16 } as const;
/** Somebody in the middle of his way: most lessons, half of the points. */
export const USUAL = { power: 140, rank: 16 } as const;
/** So many to a side at most. */
export const SIDE_MOST = 5;

const DAMAGE: Readonly<Record<ClassId, TreeId>> = { warrior: 'red_harvest', mage: 'cinderwright', ranger: 'deadeye' };
export const usualKit = (classId: ClassId, tree: TreeId = DAMAGE[classId]): Kit => ({ classId, tree, ...USUAL });
/** One who strikes, one who mends, one who shoots; then somebody who holds, and one more who burns. So three are a group, and five are one. */
const ORDER: readonly Kit[] = [usualKit('warrior'), usualKit('mage', 'hearthkeeper'), usualKit('ranger'), usualKit('warrior', 'bulwark'), usualKit('mage')];
export const USUAL_LINE_UP: LineUp = [ORDER, ORDER];

/** Who is still missing on a side of so many, when these people stand there already: each of them takes the place of whoever is most like him. */
export function standIns(lineUp: readonly Kit[], places: number, people: readonly Kit[]): Kit[] {
  const left = Array.from({ length: places }, (_, i) => lineUp[i] ?? ORDER[i % ORDER.length]!);
  for (const k of people) {
    if (left.length === 0) break;
    const like = [left.findIndex((o) => o.tree === k.tree), left.findIndex((o) => o.classId === k.classId)].find((i) => i >= 0) ?? 0;
    left.splice(like, 1);
  }
  return left;
}

/** A kit as it can be: the tree belongs to the class, and the numbers lie where there is something. */
export function properKit(k: Kit): Kit {
  const classId = CLASS_IDS.includes(k.classId) ? k.classId : 'warrior', own = TREES[classId].some((t) => t.id === k.tree);
  const within = (v: number, { least, most }: { readonly least: number; readonly most: number }): number => Math.max(least, Math.min(most, Math.round(v)));
  return { classId, tree: own ? k.tree : DAMAGE[classId], power: within(k.power, POWER), rank: within(k.rank, RANK) };
}
export const sameKit = (a: Kit, b: Kit): boolean => a.classId === b.classId && a.tree === b.tree && a.power === b.power && a.rank === b.rank;
/** Lessons learned, as a share of all there are, and talent points, for somebody of this rank. */
export const lessonsAt = (rank: number): number => Math.min(1, Math.max(0, (rank - 1) / 9));
export const pointsAt = (rank: number): number => Math.min(15, Math.max(0, rank - 1));
