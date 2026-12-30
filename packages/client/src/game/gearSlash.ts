import { AT_HOME, ARMOR_CLASSES, ITEM_BASES, RARITIES, SETS, UNIQUES, type ArmorClass, type GearDevCommand, type GearRole, type Rarity } from '@frontier/shared';

/**
 * `/gear 20 epic`, `/gear 12 rare tank`, `/gear barrow`, `/item greatsword 30 rare`, `/item nobodys_oath`: gear out of nowhere,
 * for trying it out. Called by slash.ts for words it does not know. Null: not one of mine either.
 */
export type GearSlash = { t: 'dev'; cmd: GearDevCommand } | { t: 'say'; text: string; error: boolean };
export const GEAR_HELP = '/gear <level> [common|uncommon|rare|epic] [damage|tank|heal] [cloth|leather|mail]: a whole outfit. /gear <set>: a matching suit. /item <what> [level] [rarity].' + (AT_HOME ? '' : ' /learn <n>: so many of your lessons, 0 for none. /firsts <n>: so many things done for the first time. /kit: the crude kit again. /arms: a brute\'s maul before your feet. /wear <percent>: so much left of everything you wear. /marks <n>: n of everything a mark is made of, and all there is to know of them.');

const ROLES: Readonly<Record<string, GearRole>> = { damage: 'damage', dps: 'damage', tank: 'tank', guard: 'tank', heal: 'heal', healer: 'heal' };
const HIGHEST = 60;
const bad = (text: string): GearSlash => ({ t: 'say', text, error: true });
const level = (words: readonly string[]): number | undefined => { const w = words.find((x) => /^\d+$/.test(x)); return w === undefined ? undefined : Math.max(1, Math.min(HIGHEST, Number(w))); };
const among = <T extends string>(all: readonly T[], words: readonly string[]): T | undefined => all.find((a) => words.includes(a));

export function readGearSlash(name: string, given: readonly string[]): GearSlash | null {
  const words = given.map((w) => w.toLowerCase()), rarity = among<Rarity>(RARITIES, words);
  if (name === 'gear') {
    if (words.length === 0) return { t: 'say', text: `${GEAR_HELP} Sets: ${Object.keys(SETS).join(', ')}.`, error: false };
    const set = words.find((w) => Object.hasOwn(SETS, w)), ilvl = level(words), role = words.map((w) => (Object.hasOwn(ROLES, w) ? ROLES[w] : undefined)).find((r) => r !== undefined), armor = among<ArmorClass>(ARMOR_CLASSES, words);
    if (set) return { t: 'dev', cmd: { k: 'giveSet', ilvl: 1, rarity: 'rare', set } };
    if (ilvl === undefined) return bad(`Which level? /gear 20 epic, or a set: ${Object.keys(SETS).join(', ')}`);
    return { t: 'dev', cmd: { k: 'giveSet', ilvl, rarity: rarity ?? 'uncommon', ...(role ? { role } : {}), ...(armor ? { armor } : {}) } };
  }
  if (!AT_HOME && ['learn', 'firsts', 'kit', 'arms', 'wear', 'mastery', 'chorus', 'old', 'marks', 'hour', 'great', 'camp', 'cave', 'job'].includes(name)) { const n = /^\d{1,3}$/.test(words[0] ?? '') ? Math.min(100, Number(words[0])) : undefined; return { t: 'dev', cmd: { k: 'front', do: name as 'learn', ...(n === undefined ? {} : { n }) } }; }
  if (name === 'item') {
    const base = words[0];
    if (!base) return bad('Which one? /item greatsword 30 rare, or /item nobodys_oath');
    if (!Object.hasOwn(ITEM_BASES, base) && !Object.hasOwn(UNIQUES, base)) return bad(`There is no "${base}". Kinds: ${Object.keys(ITEM_BASES).join(', ')}`);
    return { t: 'dev', cmd: { k: 'giveItem', base, ilvl: level(words.slice(1)) ?? 10, ...(rarity ? { rarity } : {}) } };
  }
  return null;
}
