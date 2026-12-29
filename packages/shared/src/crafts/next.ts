import type { ClassId } from '../data/types.ts';
import type { Goods } from '../data/goods.ts';
import { frontMaterial } from '../frontline/gear/materials.ts';
import { PLACE_SHARE } from '../items/budget.ts';
import { armorBase } from '../items/bases.ts';
import { ARMOR_SLOTS, type ArmorClass, type WornGear } from '../items/types.ts';
import { billOf } from './make.ts';
import { patternOf } from './patterns.ts';
import type { PatternDef, TradeId } from './types.ts';

/**
 * What somebody of this class would do best to make next in the second world, and what he is still short of for it: for whoever has been told to make something
 * and does not know where to begin. A weapon if that is what is asked for; else whatever covers the most of him and has not been made yet. Of the plainest stuff.
 * The mage comes with a staff, and a wand by itself would leave her weaker than she was.
 */
const FIRST: Readonly<Record<ClassId, string>> = { warrior: 'woodwright:axe', mage: 'woodwright:staff', ranger: 'woodwright:bow' };
const SUIT: Readonly<Record<ClassId, readonly [TradeId, ArmorClass]>> = { warrior: ['smith', 'mail'], mage: ['weaver', 'cloth'], ranger: ['leatherworker', 'leather'] };
const BY_SIZE = [...ARMOR_SLOTS].sort((a, b) => PLACE_SHARE[b] - PLACE_SHARE[a]);
export interface NextThing { readonly pattern: PatternDef; /** The place on the body, or the weapon. */ readonly slot: string; readonly stuff: readonly { readonly id: string; readonly name: string; readonly have: number; readonly need: number }[] }
export function nextToMake(c: ClassId, gear: WornGear, bag: readonly { readonly slot: string; readonly made?: unknown }[], goods: Goods, only?: 'weapon'): NextThing | null {
  const [trade, armor] = SUIT[c], bare = only ? undefined : BY_SIZE.find((s) => !gear[s]?.made && !bag.some((i) => i.slot === s && i.made)), id = only ? FIRST[c] : bare && `${trade}:${armorBase(armor, bare)}`, pattern = id ? patternOf(id) : undefined;
  if (!pattern) return null;
  const stuff = billOf(pattern, frontMaterial(pattern.bill[0]![0], 0), goods).map((l) => { const m = frontMaterial(l.family, 0); return { id: m.id, name: m.name, have: Math.min(l.have, l.need), need: l.need }; });
  return { pattern, slot: only ?? bare!, stuff };
}
/** The first of it he has not got enough of. */
export const shortOf = (n: NextThing): NextThing['stuff'][number] | null => n.stuff.find((s) => s.have < s.need) ?? null;
