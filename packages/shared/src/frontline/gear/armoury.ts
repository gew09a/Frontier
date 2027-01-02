import { PLACE_SHARE } from '../../items/budget.ts';
import type { GearSlot, ItemInstance } from '../../items/types.ts';
import { isCrude } from './crude.ts';
import { stepOfStrength } from './pace.ts';
import { BASE_LEVEL, TOP_STRENGTH } from './scale.ts';
import { GRADES, gradeOf, type Grade } from './strength.ts';
import { lastsMs, leftOf } from './wear.ts';

/**
 * Spare gear for our soldiers. What somebody hands in at a barracks goes onto their backs, makes them hold longer and hit harder,
 * and is worn out there as it would be on him. Nobody keeps a list of pieces: what lies in store is counted in hours that one man can
 * fight in it, by how good it is. Plain JSON, for whoever keeps the place it belongs to; nothing here changes what it is given.
 */
export type Armoury = Readonly<Partial<Record<Grade, number>>>;
export const NO_ARMOURY: Armoury = {};
/** Nobody is sent out in something that would come off him at the first gate. Below that, it waits for more of its kind. */
const ENOUGH_H = 0.5;
/** Best first: whoever goes in front gets the best. */
const BEST_FIRST: readonly Grade[] = GRADES.map(([, g]) => g).filter((g) => g !== 'crude').reverse();
/** The best on a man makes him this much better than what the camp has for everybody: no more than it does for a player. */
const BEST_MORE = 0.45;
const STRENGTH_OF = Object.fromEntries(GRADES.map(([from, g]) => [g, from])) as Readonly<Record<Grade, number>>;

/** A soldier stands in his more than he runs about in it. */
const ON_A_SOLDIER = 2;
/** Of the plainest stuff a thing costs a third of what it did (pace.ts, 2 January), and is worth no more than that to them: nobody is to dress an army out of two trees. */
const PLAIN = 1 / 3;
/** Hours one man can fight in it, if it were all he had: a chest is more of an outfit than a ring. */
export function hoursIn(i: ItemInstance): number {
  if (isCrude(i)) return 0;
  const share = i.slot === 'finger' ? PLACE_SHARE.finger1 : i.slot === 'trinket' ? PLACE_SHARE.trinket1 : i.slot === 'twohand' ? PLACE_SHARE.mainhand + PLACE_SHARE.offhand : PLACE_SHARE[i.slot as GearSlot];
  return (share * leftOf(i) * ON_A_SOLDIER * lastsMs(i) * (i.made && stepOfStrength(i.ilvl) === 0 ? PLAIN : 1)) / 3_600_000;
}
/** Handed in. */
export function lay(a: Armoury, i: ItemInstance): Armoury {
  const h = hoursIn(i), g = gradeOf(i.ilvl);
  return h <= 0 || g === 'crude' ? a : { ...a, [g]: Math.round(((a[g] ?? 0) + h) * 1000) / 1000 };
}
/** So much better than in the camp's own: health and blows alike. */
export const betterIn = (g: Grade): number => (g === 'crude' ? 1 : 1 + (BEST_MORE * (STRENGTH_OF[g] - BASE_LEVEL)) / (TOP_STRENGTH - BASE_LEVEL));
/** What each of so many men wears, the first man first. */
export function dressed(a: Armoury, men: number): Grade[] {
  const out: Grade[] = [];
  for (const g of BEST_FIRST) for (let h = a[g] ?? 0; h >= ENOUGH_H && out.length < men; h -= ENOUGH_H) out.push(g);
  while (out.length < men) out.push('crude');
  return out;
}
/** So many of them have fought for so long. */
export function used(a: Armoury, men: number, ms: number): Armoury {
  if (ms <= 0) return a;
  const left: Partial<Record<Grade, number>> = { ...a };
  let any = false;
  for (const g of dressed(a, men)) if (g !== 'crude') { left[g] = Math.max(0, Math.round(((left[g] ?? 0) - ms / 3_600_000) * 1e6) / 1e6); any = true; }
  return any ? left : a;
}
/** One line for the board and the barracks. */
export function armouryText(a: Armoury, men: number): string {
  const on = dressed(a, men).filter((g) => g !== 'crude').length, hours = Object.values(a).reduce((s, h) => s + (h ?? 0), 0);
  if (on === 0) return men > 0 ? 'The soldiers here wear basic gear. Hand in spare gear to make them stronger.' : 'There are no soldiers here yet.';
  const h = hours / on;
  return `${on === men ? 'Every soldier here' : `${on} of ${men} soldiers`} ${on === men || on === 1 ? 'wears' : 'wear'} something better, good for another ${h < 1.5 ? 'hour' : `${Math.round(h)} hours`} of fighting.`;
}
