import { GEAR_SLOTS, type ItemInstance, type WornGear } from '../../../items/types.ts';
import { isCrude } from '../crude.ts';
import type { WornMarks } from './talents.ts';
import { LINED, MARK_LIST, PART_SLOTS, type MarkDef } from './list.ts';

export * from './list.ts';
export * from './stuff.ts';
export * from './talents.ts';
export * from './where.ts';

export const MARKS: Readonly<Record<string, MarkDef>> = Object.fromEntries(MARK_LIST.map((m) => [m.id, m]));
/** Whose rare thing this is. */
export const markOfStuff = (rare: string): MarkDef | undefined => MARK_LIST.find((m) => m.of === rare);

// ── What is worn ────────────────────────────────────────────────────────────────
export const NO_MARKS: WornMarks = Object.freeze({});
const worn = new WeakMap<WornGear, WornMarks>();
export function marksWorn(gear: WornGear): WornMarks {
  let m = worn.get(gear);
  if (m) return m;
  const n: Record<string, number> = {};
  for (const s of GEAR_SLOTS) { const id = gear[s]?.mark; if (id && Object.hasOwn(MARKS, id)) n[id] = Math.min(MARKS[id]!.part === 'lining' ? LINED : 1, (n[id] ?? 0) + 1); }
  worn.set(gear, m = Object.keys(n).length > 0 ? n : NO_MARKS);
  return m;
}
export const sameMarks = (a: WornMarks, b: WornMarks): boolean => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => a[x] === b[x]); };

// ── At the bench ────────────────────────────────────────────────────────────────
/** Besides the rare thing it takes so much of the best stuff of any land, of whatever kind one has most of. */
export const MARK_TAKES = 3;
export const canCarry = (i: ItemInstance, m: MarkDef): boolean => PART_SLOTS[m.part].includes(i.slot) && !isCrude(i);
/** `had`: there is one on it already, and it has to come off first. */
export type MarkFail = 'mark' | 'place' | 'crude' | 'had' | 'rare' | 'best';
/** `best`: how much of the best stuff he has, by id. Null: it can be done. */
export function markProblem(i: ItemInstance, m: MarkDef | undefined, goods: Readonly<Record<string, number>>, best: readonly string[]): MarkFail | null {
  if (!m) return 'mark';
  if (!PART_SLOTS[m.part].includes(i.slot)) return 'place';
  if (isCrude(i)) return 'crude';
  if (i.mark) return 'had';
  if ((goods[m.of] ?? 0) < 1) return 'rare';
  return bestBill(goods, best) === null ? 'best' : null;
}
/** What of the best stuff it would take: of what he has most of first. Null: there is not enough. */
export function bestBill(goods: Readonly<Record<string, number>>, best: readonly string[]): Record<string, number> | null {
  const bill: Record<string, number> = {};
  let need = MARK_TAKES;
  for (const id of [...best].sort((a, b) => (goods[b] ?? 0) - (goods[a] ?? 0))) { const n = Math.min(need, goods[id] ?? 0); if (n > 0) { bill[id] = n; need -= n; } if (need === 0) return bill; }
  return null;
}
export const MARK_FAILS: Readonly<Record<MarkFail, string>> = {
  mark: 'Nobody knows that mark.', place: 'It does not belong on that.', crude: 'The camp\'s own would not hold it. It has to be something that was made.', had: 'There is a mark on it already. Take that one off first.',
  rare: 'You have not got the thing it is made of.', best: `It takes ${MARK_TAKES} pieces of the best stuff there is, of whatever kind.`,
};
/** With it, and without it: nothing else about the thing changes. */
export const withMark = (i: ItemInstance, id: string): ItemInstance => ({ ...i, mark: id });
export const withoutMark = (i: ItemInstance): ItemInstance => { const { mark: _, ...rest } = i; return rest; };

// ── What somebody knows of it ───────────────────────────────────────────────────
/** Kept where his mastery is kept, under this name: 1, somebody has told him where it is found; 2, he has had it in his hands. */
export const loreKey = (id: string): string => `mark:${id}`;
export const loreOf = (m: Readonly<Record<string, number>> | undefined, id: string): 0 | 1 | 2 => Math.min(2, m?.[loreKey(id)] ?? 0) as 0 | 1 | 2;
