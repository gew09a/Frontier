import { MAX_LEVEL } from '../constants.ts';
import { knownAt } from '../frontline/gear/kits.ts';
import { LEARNED_AT, SKILL_RANK } from '../frontline/gear/ranks.ts';
import { AT_HOME } from '../which.ts';
import { abilitiesForClass } from './abilities.ts';
import { AURAS } from './auras.ts';
import { FIELDS } from './fields.ts';
import type { ClassId, PlayerAbilityDef } from './types.ts';

/**
 * What class trainers teach. New characters know two abilities; the rest, and better ranks of all of
 * them, are learned for coin. Every rank makes an ability 7% stronger: damage, healing, and what it
 * leaves behind over time. What is taught late begins as strong as the others are by then, so all
 * of them end at the same strength. Abilities from talents are not taught: they grow with their owner.
 */
export interface Lesson { abil: string; rank: number; level: number; cost: number }

export const STARTING_ABILITIES: Readonly<Record<ClassId, readonly string[]>> = {
  warrior: ['savage_strike', 'cleave'], mage: ['firebolt', 'blink'], ranger: ['quick_shot', 'aimed_shot'],
};
/** From which level the first ones are taught. All others: from the level they need. */
const TAUGHT: Readonly<Record<string, number>> = {
  shield_bash: 2, shield_slam: 3, taunt: 4, defensive_stance: 5,
  arcane_blast: 2, frost_nova: 3, hush: 4, meteor: 5,
  poison_arrow: 2, disengage: 3, volley: 4,
};
const taughtAt = (a: PlayerAbilityDef): number => (AT_HOME ? TAUGHT[a.id] ?? a.levelReq : a.levelReq);

export const MAX_RANK = 10;
export const RANK_STEP = 0.07;
/** One rank for every so many levels. */
const RANK_LEVELS = 5;
export const rankMult = (rank: number): number => 1 + RANK_STEP * (Math.max(1, rank) - 1);
export const RANK_NAMES = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'] as const;
/** Ranks an ability skips because it is only taught this late. */
const headStart = (a: PlayerAbilityDef): number => (!AT_HOME || a.talent || taughtAt(a) <= RANK_LEVELS ? 0 : Math.floor(taughtAt(a) / RANK_LEVELS));
/** How strong this rank of it is. */
export const skillOf = (a: PlayerAbilityDef, rank: number): number => rankMult(headStart(a) + rank);
export const ranksOf = (a: PlayerAbilityDef): number => (grows(a) ? MAX_RANK - headStart(a) : 1);
/** What came with a talent is as good as its owner. */
export const rankFromLevel = (level: number): number => (AT_HOME ? Math.max(1, Math.min(MAX_RANK, Math.floor(level / RANK_LEVELS))) : SKILL_RANK);

const cost = (level: number, rank: number): number => (rank === 1 ? 12 * level : Math.round(9 * level ** 1.75));

const auraGrows = (id: string): boolean => { const a = AURAS[id]; return a?.tick !== undefined || a?.absorb !== undefined || a?.pulse !== undefined; };
/** A better rank of something that neither hurts, heals nor shields would change nothing. */
export const grows = (a: PlayerAbilityDef): boolean => a.effects.some((f) => f.t === 'damage' || f.t === 'heal' || (f.t === 'aura' && auraGrows(f.aura)) || (f.t === 'field' && FIELDS[f.field]!.effects.some((x) => x.t === 'damage' || x.t === 'heal')) || (f.t === 'pet' && f.order === 'strike'));

/** New abilities up to level 5, then something better at every level: rank II of the first ones from 5 on, III from 10, and so forth; what is taught later improves every fifth level after that. */
function lessonsFor(c: ClassId): Lesson[] {
  const mine = abilitiesForClass(c).filter((a) => !a.talent), out: Lesson[] = [];
  // Over there a rank brings an ability by itself, once and as good as it gets.
  if (!AT_HOME) return mine.filter((a) => LEARNED_AT[c][a.id] !== undefined).map((a) => ({ abil: a.id, rank: 1, level: a.levelReq, cost: 0 })).sort((a, b) => a.level - b.level);
  for (const a of mine) if (!STARTING_ABILITIES[c].includes(a.id)) { const level = taughtAt(a); out.push({ abil: a.id, rank: 1, level, cost: cost(level, 1) }); }
  const early = mine.filter((a) => grows(a) && taughtAt(a) <= RANK_LEVELS);
  for (const a of mine.filter(grows)) {
    const first = early.includes(a) ? early.indexOf(a) : taughtAt(a);
    for (let rank = 2; rank <= ranksOf(a); rank++) { const level = Math.min(MAX_LEVEL, RANK_LEVELS * (rank - 1) + first); out.push({ abil: a.id, rank, level, cost: cost(level, rank) }); }
  }
  return out.sort((a, b) => a.level - b.level || a.rank - b.rank);
}
export const LESSONS: Readonly<Record<ClassId, readonly Lesson[]>> = { warrior: lessonsFor('warrior'), mage: lessonsFor('mage'), ranger: lessonsFor('ranger') };

/** Ability id → rank. What is not in there has not been learned. */
export type Known = Readonly<Record<string, number>>;
export const startingKnown = (c: ClassId): Known => Object.fromEntries(STARTING_ABILITIES[c].map((a) => [a, 1]));
/** For those who never met a trainer: characters from before there were any, and the training ground. Every ability of their level, plain. */
export const untaughtKnown = (c: ClassId, level: number): Known => !AT_HOME ? knownAt(c, 1) : Object.fromEntries(abilitiesForClass(c).filter((a) => !a.talent && a.levelReq <= level).map((a) => [a.id, 1]));
/** Everything a trainer has for somebody of this level. */
export function taughtBy(c: ClassId, level: number, rank = MAX_RANK): Known {
  const out: Record<string, number> = { ...startingKnown(c) };
  for (const l of LESSONS[c]) if (l.level <= level && l.rank <= rank) out[l.abil] = Math.max(out[l.abil] ?? 0, l.rank);
  return out;
}

export type LessonState = 'known' | 'open' | 'level' | 'coins' | 'later';
/** What stands between somebody and a lesson. `later`: the rank before it comes first. */
export function lessonState(l: Lesson, known: Known, level: number, coins: number): LessonState {
  const have = known[l.abil] ?? 0;
  if (have >= l.rank) return 'known';
  if (have < l.rank - 1) return 'later';
  if (level < l.level) return 'level';
  return coins < l.cost ? 'coins' : 'open';
}
