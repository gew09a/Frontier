import type { BiomeId, RegionId } from '../continent/api.ts';
import type { GoodDef } from '../data/goods.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { EnemyDraft } from '../realm/draft.ts';
import type { Choice, CountryFinds, FindEffect, FindText, Yield } from './types.ts';

/** Short words for whoever writes the finds of a country. Only shapes in here: this file is read before anything else is there. */

export interface BeastDraft extends Omit<EnemyDraft, 'carries' | 'level'> { level: number; /** What it has on it, and nothing else has. */ trophy: { name: string; desc: string } }
export interface Lore extends CountryFinds { goods: Readonly<Record<string, GoodDef>>; beasts: Readonly<Record<string, BeastDraft>> }

/** `eat`: share of health it gives back; then it is food. */
export interface Take { id: string; name: string; desc: string; worth: number; eat?: number; in?: readonly BiomeId[]; look?: StructureKind }
export const goodId = (region: RegionId, name: string): string => `${region}:f_${name}`;
/** The same for an enemy: the name of a beast in the lore, and its id in the game. */
export const beastId = (region: RegionId, name: string): `${RegionId}:${string}` => `${region}:f_${name}`;
export const trophyId = (region: RegionId, name: string): string => goodId(region, `${name}_trophy`);

export interface LoreDraft extends Omit<CountryFinds, 'yields'> {
  yields: { herb: readonly Take[]; ore: readonly Take[]; fishing: readonly Take[]; bees: Take; fruit: readonly Take[] };
  beasts: Readonly<Record<string, BeastDraft>>;
}
export function lore(d: LoreDraft): Lore {
  const { region } = d, goods: Record<string, GoodDef> = {}, [lo] = LEVELS[region];
  const add = (t: Take): Yield => {
    const id = goodId(region, t.id);
    goods[id] = { id, name: t.name, kind: t.eat ? 'food' : 'junk', desc: t.eat ? `${t.desc} Restores ${Math.round(t.eat * 100)}% of your health over 10 sec. Only out of combat.` : t.desc, price: 0, worth: t.worth, minLevel: t.eat ? Math.max(1, lo - 4) : 1, ...(t.eat ? { effect: { t: 'eat', share: t.eat } } : {}) };
    return { good: id, name: t.name, ...(t.in ? { in: t.in } : {}), ...(t.look ? { look: t.look } : {}) };
  };
  const yields = { herb: d.yields.herb.map(add), ore: d.yields.ore.map(add), fishing: d.yields.fishing.map(add), bees: add(d.yields.bees), fruit: d.yields.fruit.map(add) };
  for (const [name, b] of Object.entries(d.beasts)) { const id = trophyId(region, name); goods[id] = { id, name: b.trophy.name, kind: 'junk', desc: b.trophy.desc, price: 0, worth: Math.round(b.level * 26), minLevel: 1 }; }
  return { ...d, yields, goods };
}
/** Lowest and highest, for what has to be known before the regions are. A test holds it against REGIONS. */
export const LEVELS: Readonly<Record<RegionId, readonly [number, number]>> = {
  hollowdown: [8, 14], sallowfen: [12, 18], elderwood: [14, 20], skerrow: [16, 22], dawnreach: [18, 24], highmarch: [20, 26], amberveldt: [24, 30], jadewater: [26, 32], sunscar: [28, 36], frostmere: [30, 37], gloamwood: [35, 41], palewaste: [36, 42], cinderlands: [40, 46], stormcrown: [42, 47], wyrmspine: [45, 50], riven: [47, 50],
};

// ── Outcomes ────────────────────────────────────────────────────────────────────
export const coins = (share: number): FindEffect => ({ t: 'coins', share });
export const goods = (good: string, n = 1): FindEffect => ({ t: 'goods', good, n });
export const gear = (rarity: 'common' | 'uncommon' | 'rare' | 'epic' = 'uncommon', slot?: Extract<FindEffect, { t: 'gear' }>['slot']): FindEffect => ({ t: 'gear', rarity, ...(slot ? { slot } : {}) });
export const aura = (id: string): FindEffect => ({ t: 'aura', aura: id });
export const heal: FindEffect = { t: 'heal' }, lift: FindEffect = { t: 'lift' }, across: FindEffect = { t: 'across' };
export const hurt = (share: number): FindEffect => ({ t: 'hurt', share });
export const foes = (who: Extract<FindEffect, { t: 'foes' }>['who'], then: readonly FindEffect[] = [], after?: string): FindEffect => ({ t: 'foes', who, then, ...(after ? { after } : {}) });
export const reveal = (n = 3, within = 900): FindEffect => ({ t: 'reveal', n, within });
export const luck = (...of: readonly (readonly [w: number, says: string, ...gives: FindEffect[]])[]): FindEffect => ({ t: 'luck', of: of.map(([w, says, ...gives]) => ({ w, says, gives })) });
/** One thing one may do. */
export const may = (text: string, says: string, gives: readonly FindEffect[] = [], more: Omit<Choice, 'text' | 'says' | 'gives'> = {}): Choice => ({ text, says, gives, ...more });
/** The same dice everywhere: small, middling and foolish. */
export const throwDice = (copper: number, note?: string): Choice => ({ text: `Throw for ${copper >= 100 ? `${copper / 100} silver` : `${copper} copper`}`, ...(note ? { note } : {}), costs: { copper }, gives: [{ t: 'dice', stake: copper }], says: '', open: true, again: 0 });
export const text = (name: string, more: Omit<FindText, 'name'> = {}): FindText => ({ name, ...more });
