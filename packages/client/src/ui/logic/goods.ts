import { AURAS, GOODS, RIDE, type GoodDef, type Goods } from '@frontier/shared';

/** The two quick slots beside the abilities. */
export type Quick = 'potion' | 'food';
const strength = (d: GoodDef): number => (d.effect?.t === 'heal' || d.effect?.t === 'eat' ? d.effect.share : 0);

/** The best thing I carry, and may already use, that heals: at once, or over a meal. */
export function bestGood(kind: Quick, goods: Goods, level: number): GoodDef | null {
  const wants = kind === 'potion' ? 'heal' : 'eat';
  let best: GoodDef | null = null;
  for (const id in goods) {
    const d = GOODS[id];
    if (!d || !goods[id] || d.effect?.t !== wants || d.minLevel > level) continue;
    if (!best || strength(d) > strength(best)) best = d;
  }
  return best;
}

export interface Eater { /** Sits on a horse already. */ riding?: boolean; level: number; combat: boolean; /** Health is below full. */ hurt: boolean; /** Ms until the next one of this kind. */ wait: number }
/** Why this cannot be eaten or drunk now. The server has the last word; this one is quicker. */
export function useRefusal(d: GoodDef, me: Eater): string | null {
  if (d.kind === 'recipe') return 'You know it by heart. Make it where your trade is worked';
  if (d.kind === 'rare') return 'A mark is made of it, at any bench';
  if (!d.effect) return 'Nobody eats that. Merchants pay for it';
  if (me.level < d.minLevel) return `${d.name} is for level ${d.minLevel} and up`;
  if (d.kind === 'camp') return me.combat ? 'You can\'t do that in combat' : null;
  if (d.kind === 'horse') return me.combat && !me.riding ? 'You can\'t do that in combat' : null;
  if (d.kind === 'food' && me.combat) return 'You cannot eat in a fight';
  if (me.wait > 0) return d.kind === 'food' ? 'You are still chewing' : `Another draught in ${Math.ceil(me.wait / 1000)} sec`;
  if (!me.hurt && d.effect.t !== 'aura') return 'You are not hurt';
  return null;
}

/** What it does, in one short line. */
export function goodLine(d: GoodDef): string {
  const e = d.effect;
  return e?.t === 'ride' ? `${Math.round((RIDE.pace - 1) * 100)}% faster than on foot` : e?.t === 'heal' ? `Heals ${Math.round(e.share * 100)}% at once` : e?.t === 'eat' ? `Heals ${Math.round(e.share * 100)}% over ${Math.round(AURAS.eating!.durationMs / 1000)} sec` : d.desc.replace(/\.$/, '');
}

export const KIND_NAMES = { camp: 'Of your own', horse: 'Horse', food: 'Food', potion: 'Draught', junk: 'Odds and ends', material: 'Material', recipe: 'Recipe', rare: 'Rare thing, for a mark' } as const;
