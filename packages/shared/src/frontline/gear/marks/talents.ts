import { CLASS_IDS } from '../../../data/classes.ts';
import type { ClassId } from '../../../data/types.ts';
import type { TalentMod, Talents } from '../../../talents/types.ts';
import { MARK_LIST } from './list.ts';

/** Marks as the sum of talents knows them (talents/mods.ts). A file of its own because that sum is older than everything that knows about gear, and must not ask it. */
/** `mark_spill.mage`: a mark means other abilities for another class. */
export const markKey = (id: string, c: ClassId): string => `mark_${id}.${c}`;
export interface GearTalent { readonly classId: ClassId; readonly name: string; readonly mark: string; mods(rank: number): readonly TalentMod[] }
export const MARK_TALENTS: Readonly<Record<string, GearTalent>> = Object.fromEntries(MARK_LIST.flatMap((m) => CLASS_IDS.map((c) => [markKey(m.id, c), { classId: c, name: m.name, mark: m.id, mods: (n: number) => m.mods(c, n) }])));

/** Marks on what somebody wears, and how many pieces of each. */
export type WornMarks = Readonly<Record<string, number>>;
/** One object for one set of talents and marks: what is worked out from them is remembered by the object. */
const together = new WeakMap<Talents, Map<string, Talents>>();
/** What somebody has learned, and what is marked on what he wears. Client and server ask the same way. */
export function withMarks(classId: ClassId, talents: Talents, marks: WornMarks | undefined): Talents {
  const ids = marks ? Object.keys(marks).sort() : [];
  if (ids.length === 0) return talents;
  let mine = together.get(talents);
  if (!mine) together.set(talents, mine = new Map());
  const key = `${classId} ${ids.map((id) => `${id}${marks![id]}`).join(' ')}`;
  let t = mine.get(key);
  if (!t) mine.set(key, t = { ...talents, ...Object.fromEntries(ids.map((id) => [markKey(id, classId), marks![id]!])) });
  return t;
}
