import { ABILITIES } from '../data/abilities.ts';
import { GOODS } from '../data/goods.ts';
import type { Known } from '../data/training.ts';
import type { ClassId } from '../data/types.ts';

/**
 * The action bar: two rows of twelve places. The first answers to 1-9, 0, - and =, the second to the
 * same with Shift. In a place lies an ability by its id, a good as `good:<id>`, or `quick:potion`
 * and `quick:food`, which are whatever of the kind is best and in the bag.
 */
export const BAR_ROW = 12;
export const BAR_SLOTS = 24;
export type BarEntry = string | null;
export type ActionBar = readonly BarEntry[];

export const QUICK = { potion: 'quick:potion', food: 'quick:food' } as const;
/** Where draughts and food have always been: 7 and 8. */
const QUICK_AT: readonly (readonly [number, string])[] = [[6, QUICK.potion], [7, QUICK.food]];
const GOOD = 'good:';
export const goodEntry = (id: string): string => GOOD + id;
/** The good in this place, or null if something else is. */
export const goodOf = (entry: BarEntry): string | null => (entry?.startsWith(GOOD) ? entry.slice(GOOD.length) : null);

const isQuick = (e: string): boolean => e === QUICK.potion || e === QUICK.food;
/** Could a character of this class ever have that on the bar? */
export function mayLie(classId: ClassId, entry: string): boolean {
  if (isQuick(entry)) return true;
  const good = goodOf(entry);
  if (good !== null) return Object.hasOwn(GOODS, good) && GOODS[good]!.effect !== undefined;
  return Object.hasOwn(ABILITIES, entry) && (ABILITIES[entry]!.classId === classId || ABILITIES[entry]!.anyone === true);
}

/** New abilities go to the place they are made for if it is one of the first six and free, otherwise to the first free one. */
export function placeNew(bar: ActionBar, abils: readonly string[]): ActionBar {
  let out: BarEntry[] | null = null;
  for (const id of abils) {
    const now = out ?? bar;
    if (now.includes(id)) continue;
    const own = ABILITIES[id]!.slot - 1, at = own < 6 && now[own] === null ? own : now.indexOf(null);
    // Full: it waits in the book.
    if (at < 0) break;
    (out ??= [...bar])[at] = id;
  }
  return out ?? bar;
}
const inOrder = (known: Known): string[] => Object.keys(known).filter((id) => Object.hasOwn(ABILITIES, id)).sort((a, b) => ABILITIES[a]!.slot - ABILITIES[b]!.slot);

/** For those who have never arranged anything. */
export function defaultBar(known: Known): ActionBar {
  const bar: BarEntry[] = Array.from({ length: BAR_SLOTS }, () => null);
  for (const [i, e] of QUICK_AT) bar[i] = e;
  return placeNew(bar, inOrder(known));
}

/** Whatever came from outside, made into a bar of this class: right length, nothing foreign, nothing twice. Null if there is nothing to be made of it. */
export function barFrom(raw: unknown, classId: ClassId): ActionBar | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  return Array.from({ length: BAR_SLOTS }, (_, i): BarEntry => {
    const e: unknown = raw[i];
    if (typeof e !== 'string' || seen.has(e) || !mayLie(classId, e)) return null;
    seen.add(e);
    return e;
  });
}

/** After learning or forgetting: what is no longer known leaves the bar, what is new finds a place. */
export function barAfter(bar: ActionBar, before: Known, now: Known): ActionBar {
  const gone = bar.some((e) => e !== null && Object.hasOwn(ABILITIES, e) && !now[e] && before[e]);
  const kept = gone ? bar.map((e) => (e !== null && Object.hasOwn(ABILITIES, e) && !now[e] && before[e] ? null : e)) : bar;
  return placeNew(kept, inOrder(now).filter((id) => !before[id]));
}

/** Drag and drop: `from` a place on the bar, or null for something out of the book or the bag. What was there goes where the other came from. */
export function moved(bar: ActionBar, entry: string, from: number | null, to: number | null): ActionBar {
  const out = [...bar];
  if (from !== null) out[from] = null;
  else for (let i = 0; i < out.length; i++) if (out[i] === entry) out[i] = null;
  if (to !== null && to >= 0 && to < BAR_SLOTS) {
    const was = out[to] ?? null;
    out[to] = entry;
    if (from !== null) out[from] = was;
  }
  return out;
}
export const sameBar = (a: ActionBar, b: ActionBar): boolean => a === b || (a.length === b.length && a.every((e, i) => e === b[i]));
