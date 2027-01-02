import type { ClassId } from '@frontier/shared';
import { PATTERN_LIST } from '@frontier/shared/crafts';
import { ITEM_BASES } from '@frontier/shared';
import { costAt } from '@frontier/shared/frontline';

/** An outfit, made: every piece of it, in stuff, less the third one gets back. */
const SUITS: Readonly<Record<ClassId, readonly string[]>> = {
  warrior: ['mail_head', 'mail_shoulders', 'plate', 'mail_wrists', 'mail_hands', 'mail_waist', 'mail_legs', 'mail_feet', 'cloak', 'ring', 'ring', 'amulet', 'ember', 'ember', 'sword', 'shield'],
  mage: ['cloth_head', 'cloth_shoulders', 'robe', 'cloth_wrists', 'cloth_hands', 'cloth_waist', 'cloth_legs', 'cloth_feet', 'cloak', 'ring', 'ring', 'amulet', 'ember', 'ember', 'staff'],
  ranger: ['leather_head', 'leather_shoulders', 'leather', 'leather_wrists', 'leather_hands', 'leather_waist', 'leather_legs', 'leather_feet', 'cloak', 'quiver', 'ring', 'ring', 'amulet', 'ember', 'ember', 'bow'],
};
/** The bases of it, for whoever reckons with each piece. */
export const suitOf = (c: ClassId): readonly string[] => SUITS[c];
export const suitCost = (c: ClassId, step = 0): number => (SUITS[c].reduce((n, b) => n + (PATTERN_LIST.find((p) => p.base === b)?.bill.reduce((m, [, k]) => m + costAt(k, step, /hand$/.test(ITEM_BASES[b]!.slot) && ITEM_BASES[b]!.slot !== 'offhand'), 0) ?? 0), 0) * 2) / 3;
