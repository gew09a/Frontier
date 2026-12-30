import { KITS, gainOf, powerOf, type Gain } from '@frontier/shared/frontline';
import { ABILITIES, emptyGear, type ClassId, type GearRole, type GearSlot, type InventoryState, type ItemInstance } from '@frontier/shared';
import { roleOf } from './gear.ts';

/** The second world: what is said first of a thing one might wear. How strong it is against what is there, then what one would notice, and only then the small numbers. */
export const gainFor = (item: ItemInstance, inv: InventoryState | null, c: ClassId, place?: GearSlot): Gain => gainOf(c, inv?.gear ?? emptyGear(), item, roleOf(c), place);

/** "Power 120, was 100". */
export const leadOf = (g: Pick<Gain, 'strength' | 'was'>): string => (g.was === null ? `Power ${powerOf(g.strength)}, slot is empty` : g.was === g.strength ? `Power ${powerOf(g.strength)}, same as now` : `Power ${powerOf(g.strength)}, currently ${powerOf(g.was)}`);
export const leadTone = (g: Pick<Gain, 'strength' | 'was'>): 'up' | 'down' | 'even' => (g.was === null || g.strength > g.was ? 'up' : g.strength < g.was ? 'down' : 'even');

/** Under this nobody would notice, and nobody is told. */
const NOTHING = 0.001;
const much = (v: number): string => (Math.abs(v) < 0.0095 ? 'a little' : `${Math.round(Math.abs(v) * 100)}%`);
/** "You hit 3% harder and stand 2% longer". Empty where it makes no difference. */
export function playOf(g: Gain, role: GearRole = 'damage'): string {
  const parts: string[] = [];
  if (role === 'heal') { if (Math.abs(g.mend) > NOTHING) parts.push(`heal ${much(g.mend)} ${g.mend > 0 ? 'more' : 'less'}`); } else if (Math.abs(g.hit) > NOTHING) parts.push(`deal ${much(g.hit)} ${g.hit > 0 ? 'more' : 'less'} damage`);
  if (Math.abs(g.stand) > NOTHING) parts.push(g.stand > 0 ? `survive ${much(g.stand)} longer` : `survive ${much(g.stand)} less`);
  // One gain and one loss is a choice, and says so.
  const but = parts.length === 2 && (role === 'heal' ? g.mend : g.hit) > 0 !== g.stand > 0;
  return parts.length ? `You ${parts.join(but ? ', but ' : ' and ')}` : '';
}
/** Whatever else changes with it: the abilities a weapon brings, a hand left empty, the number beside my name. */
export function restOf(g: Gain): string[] {
  const name = (id: string): string => ABILITIES[id]?.name ?? id, both = (k: Gain['to']): string => KITS[k].pair.map(name).join(' and '), out: string[] = [];
  if (g.from !== g.to) out.push(`You gain ${both(g.to)} and lose ${both(g.from)}`);
  if (g.bare) out.push('Two-handed: your off hand will be empty');
  if (g.then !== g.mine) out.push(`Your power: ${g.mine} now, ${g.then} with this item`);
  return out;
}
