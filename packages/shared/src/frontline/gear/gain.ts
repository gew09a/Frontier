import { CRIT_MULT, armorMitigation, playerStats, type CombatStats } from '../../combat.ts';
import type { ClassId } from '../../data/types.ts';
import { PLACE_SHARE } from '../../items/budget.ts';
import { swapFor } from '../../items/equip.ts';
import type { GearRole, GearSlot, ItemInstance, WornGear } from '../../items/types.ts';
import { kitFor, type KitId } from './kits.ts';
import { gapMult } from './power.ts';
import { finePowerOf, strengthOf } from './strength.ts';

/**
 * What it would be to wear a thing: how strong it is against what is there now, and what one would notice of it in a fight. Strength decides over
 * here, so that comes first, then this, and the small numbers last. Pure; the page only puts words to it (ui/logic/gain.ts).
 */
export interface Gain {
  /** Of the thing, and of what it takes the place of: two hands count as one. Null: nothing is there. */ strength: number; was: number | null;
  off: readonly ItemInstance[];
  /** 0.03 is three percent more: of what I do to them, of how long I stand, of what I mend. */ hit: number; stand: number; mend: number;
  /** My power, now and then, to a tenth. */ mine: number; then: number;
  /** Other hands, other abilities. */ from: KitId; to: KitId;
  /** Taking this in one hand leaves the other one with nothing in it. */ bare: boolean;
}
/** Against somebody of a post, and the power between him and me counts as it does in a fight (power.ts). */
const AGAINST = 15;
const hits = (s: CombatStats): number => s.power * (1 + (CRIT_MULT - 1) * s.crit) * (1 + s.haste);
const stands = (s: CombatStats): number => s.maxHp / (1 - armorMitigation(s.armor, AGAINST)) / (1 - s.guard);
const mends = (s: CombatStats): number => s.power * (1 + 0.5 * s.crit) * (1 + s.haste) * (1 + s.spirit);

export function gainOf(c: ClassId, gear: WornGear, item: ItemInstance, role: GearRole = 'damage', wanted?: GearSlot): Gain {
  const { place, off } = swapFor(gear, item, wanted, role), next: Record<GearSlot, ItemInstance | null> = { ...gear }, gone = off.map((p) => gear[p]!);
  for (const p of off) next[p] = null;
  next[place] = item;
  const stats = (g: WornGear): CombatStats => playerStats(c, 1, { gear: Object.values(g) }), a = stats(gear), b = stats(next), all = off.reduce((n, p) => n + PLACE_SHARE[p], 0);
  const wasMine = strengthOf(gear), isMine = strengthOf(next), out = gapMult(isMine, AGAINST) / gapMult(wasMine, AGAINST), into = gapMult(AGAINST, wasMine) / gapMult(AGAINST, isMine);
  return {
    strength: item.ilvl, was: all > 0 ? Math.round(off.reduce((n, p) => n + PLACE_SHARE[p] * gear[p]!.ilvl, 0) / all) : null, off: gone,
    hit: (out * hits(b)) / hits(a) - 1, stand: (into * stands(b)) / stands(a) - 1, mend: mends(b) / mends(a) - 1, mine: finePowerOf(gear), then: finePowerOf(next),
    from: kitFor(c, { mainhand: gear.mainhand, offhand: gear.offhand }), to: kitFor(c, { mainhand: next.mainhand, offhand: next.offhand }),
    bare: (item.slot === 'mainhand' || item.slot === 'offhand') && gone.some((i) => i.slot === 'twohand'),
  };
}
