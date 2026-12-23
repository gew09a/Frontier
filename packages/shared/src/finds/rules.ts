import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import type { ClassId } from '../data/types.ts';
import { taleCoins, taleXp } from '../realm/author.ts';
import { BOOKS } from '../realm/books.ts';
import { gearFor } from '../realm/rewards.ts';
import type { ItemInstance } from '../items/index.ts';
import { WILD_PACKS } from '../continent/wild.ts';
import type { RegionId } from '../continent/api.ts';
import { hashString } from '../rng.ts';
import { FIND_KINDS } from './kinds.ts';
import { luckOf } from './defs.ts';
import type { Choice, FindEffect, FindDef, FoePick } from './types.ts';

/** What finds are worth, and who guards them. */

/** Finding one: about a quarter of a quest. What bites pays for being beaten as well, and a whole set like a quest. */
export const foundXp = (f: FindDef): number => taleXp(f.level, 0.24);
export const beatenXp = (f: FindDef): number => taleXp(f.level, 0.3);
export const setXp = (level: number): number => taleXp(level, 1.4);
/** Telling somebody in a town whose grave one has found. */
export const wordXp = (f: FindDef): number => taleXp(f.level, 0.5);
export const findCoins = (f: FindDef, share: number): number => Math.max(3, Math.round(taleCoins(f.level, share)));

const SLOTS = ['weapon', 'head', 'chest', 'legs', 'hands', 'feet', 'shoulders', 'waist', 'wrists', 'back', 'neck', 'ring', 'trinket', 'offhand'] as const;
/** The piece of gear a find has for this class: always the same one. */
export function findGear(f: FindDef, e: Extract<FindEffect, { t: 'gear' }>, c: ClassId): ItemInstance | null {
  const from = Math.floor(luckOf(f, 'slot')() * SLOTS.length), ilvl = f.level + (e.rarity === 'rare' ? 1 : 0);
  if (e.slot) return gearFor({ slot: e.slot, ilvl, rarity: e.rarity }, c, f.id);
  // A class may have nothing for some place: then the next one.
  for (let i = 0; i < SLOTS.length; i++) { const g = gearFor({ slot: SLOTS[(from + i) % SLOTS.length]!, ilvl, rarity: e.rarity }, c, f.id); if (g) return g; }
  return null;
}
/** Whether something of this goes into the bag, where there may be no room. `luck` counts as if it did. */
export const givesGear = (gives: readonly FindEffect[]): boolean => gives.some((e) => e.t === 'gear' || (e.t === 'luck' && e.of.some((o) => givesGear(o.gives))));

// ── Who comes ───────────────────────────────────────────────────────────────────
const MEN = new Set(['cutthroat', 'poacher', 'rusk', 'skirmisher', 'cultist', 'brute', 'champion', 'guard', 'cult_blade', 'cult_thrall', 'cult_voice', 'clan_raider', 'clan_seer', 'pirate_cutlass', 'pirate_gunner', 'pirate_captain', 'nomad_blade', 'nomad_archer', 'nomad_seer', 'veldt_lancer', 'veldt_archer', 'veldt_singer', 'lizard_hunter', 'lizard_shaman', 'rime_hunter', 'rime_caller', 'umbral_cultist', 'wyrmkin', 'wyrmkin_seer', 'burrowkin', 'fusetosser', 'ogre']);
const DEAD = new Set(['skeleton', 'wight', 'barrow_guard', 'ghoul', 'drowned', 'drowned_monk', 'bone_archer', 'bone_mage', 'bog_wraith', 'shade', 'revenant', 'embalmed', 'embalmed_priest', 'frost_dead', 'hollow_choir', 'charnel_hulk', 'lantern_eater']);
const sortOf = (id: EnemyId): '@man' | '@dead' | '@beast' => { const b = ENEMIES[id].body ?? id; return MEN.has(b) ? '@man' : DEAD.has(b) ? '@dead' : '@beast'; };
const sorted = new Map<RegionId, Record<'@man' | '@dead' | '@beast', EnemyId[]>>();
function kindsIn(region: RegionId): Record<'@man' | '@dead' | '@beast', EnemyId[]> {
  let s = sorted.get(region);
  if (!s) {
    s = { '@man': [], '@dead': [], '@beast': [] };
    const book = BOOKS.find((b) => b.id === region), ids = book ? (Object.values(book.enemies).filter((e) => e.rank === 'normal' && e.hp > 0).map((e) => e.id)) : [...new Set(WILD_PACKS[region].flatMap((p) => p.who))];
    for (const id of ids) s[sortOf(id)].push(id);
    for (const l of Object.values(s)) l.sort((a, b) => ENEMIES[a].level - ENEMIES[b].level || (a < b ? -1 : 1));
    sorted.set(region, s);
  }
  return s;
}
const ANYBODY: Readonly<Record<'@man' | '@dead' | '@beast', readonly EnemyId[]>> = { '@man': ['cutthroat', 'poacher'], '@dead': ['skeleton', 'wight'], '@beast': ['wolf', 'bear'] };
/** Who of the Host is out on the road in twos and threes, and from which level on (war/people.ts). */
const SOLDIERS: readonly (readonly [from: number, id: EnemyId])[] = [[1, 'host:levy'], [1, 'host:pike'], [8, 'host:crossbow'], [18, 'host:veteran']];
/** Somebody of that sort who is at home in this country and of about this strength. `i`: the first one, the second. */
export function foeFor(f: FindDef, pick: FoePick, i: number): EnemyId {
  if (!pick.startsWith('@')) return pick as EnemyId;
  if (pick === '@host') { const l = SOLDIERS.filter(([from]) => f.level >= from); return l[(hashString(f.id) + i) % l.length]![1]; }
  const sort = pick as '@man', list = kindsIn(f.region)[sort], fit = list.filter((id) => ENEMIES[id].level <= f.level + 1).slice(-3), from = fit.length ? fit : list.length ? list.slice(0, 1) : ANYBODY[sort];
  return from[(hashString(f.id) + i) % from.length]!;
}

// ── What can be chosen ──────────────────────────────────────────────────────────
/** Everything one may do there. A find where F just does the one thing has none. */
export const choicesOf = (f: FindDef): readonly Choice[] => f.text.choices ?? [];
/** One reads or decides something there, instead of working on it. */
export const isRead = (f: FindDef): boolean => choicesOf(f).length > 0 || (FIND_KINDS[f.kind].ms === 0 && FIND_KINDS[f.kind].verb !== '');
export const costOf = (f: FindDef, c: Choice): { coins: number; goods: Readonly<Record<string, number>> } => ({ coins: c.costs?.copper ?? (c.costs?.coins ? findCoins(f, c.costs.coins) : 0), goods: c.costs?.goods ?? {} });

/** Two dice each; whoever stands by the road wins a draw. */
export interface Throw { mine: readonly [number, number]; theirs: readonly [number, number]; won: boolean }
export function throwOnce(rng: () => number): Throw {
  const d = (): number => 1 + Math.floor(rng() * 6), mine = [d(), d()] as const, theirs = [d(), d()] as const;
  return { mine, theirs, won: mine[0] + mine[1] > theirs[0] + theirs[1] };
}
