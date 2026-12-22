import { ABILITIES } from './abilities.ts';
import { AURAS } from './auras.ts';
import type { ClassId, PlayerAbilityDef } from './types.ts';

/**
 * What class trainers teach. New characters know two abilities; the rest, and better ranks of all of
 * them, are learned for coin. Every rank makes an ability 7% stronger: damage, healing, and what it
 * leaves behind over time.
 */
export interface Lesson { abil: string; rank: number; level: number; cost: number }

export const STARTING_ABILITIES: Readonly<Record<ClassId, readonly string[]>> = {
  warrior: ['savage_strike', 'cleave'], mage: ['firebolt', 'arcane_mend'], ranger: ['quick_shot', 'aimed_shot'],
};
/** From which level each ability is taught. */
const TAUGHT: Readonly<Record<string, number>> = {
  shield_bash: 2, shield_slam: 3, taunt: 4, defensive_stance: 5,
  arcane_blast: 2, frost_nova: 3, blink: 4, meteor: 5,
  poison_arrow: 2, disengage: 3, volley: 4,
};
export const MAX_RANK = 4;
export const RANK_STEP = 0.07;
export const rankMult = (rank: number): number => 1 + RANK_STEP * (Math.max(1, rank) - 1);
export const RANK_NAMES = ['', 'I', 'II', 'III', 'IV'] as const;

const cost = (level: number, rank: number): number => (rank === 1 ? 12 * level : Math.round(9 * level ** 1.75));

/** A better rank of something that neither hurts nor heals would change nothing. */
const improves = (a: PlayerAbilityDef): boolean => a.effects.some((f) => f.t === 'damage' || f.t === 'heal' || (f.t === 'aura' && AURAS[f.aura]?.tick !== undefined));

/** New abilities up to level 5, then something better at every level: rank II from 5 on, III from 10, IV from 15. */
function lessonsFor(c: ClassId): Lesson[] {
  const mine = Object.values(ABILITIES).filter((a) => a.classId === c).sort((a, b) => a.slot - b.slot), out: Lesson[] = [];
  for (const a of mine) if (!STARTING_ABILITIES[c].includes(a.id)) { const level = TAUGHT[a.id]!; out.push({ abil: a.id, rank: 1, level, cost: cost(level, 1) }); }
  mine.filter(improves).forEach((a, i) => { for (let rank = 2; rank <= MAX_RANK; rank++) { const level = Math.min(20, 5 * (rank - 1) + i); out.push({ abil: a.id, rank, level, cost: cost(level, rank) }); } });
  return out.sort((a, b) => a.level - b.level || a.rank - b.rank);
}
export const LESSONS: Readonly<Record<ClassId, readonly Lesson[]>> = { warrior: lessonsFor('warrior'), mage: lessonsFor('mage'), ranger: lessonsFor('ranger') };

/** Ability id → rank. What is not in there has not been learned. */
export type Known = Readonly<Record<string, number>>;
export const startingKnown = (c: ClassId): Known => Object.fromEntries(STARTING_ABILITIES[c].map((a) => [a, 1]));
/** For those who never met a trainer: characters from before there were any, and the training ground. Every ability of their level, plain. */
export const untaughtKnown = (c: ClassId, level: number): Known => Object.fromEntries(Object.values(ABILITIES).filter((a) => a.classId === c && a.levelReq <= level).map((a) => [a.id, 1]));

export type LessonState = 'known' | 'open' | 'level' | 'coins' | 'later';
/** What stands between somebody and a lesson. `later`: the rank before it comes first. */
export function lessonState(l: Lesson, known: Known, level: number, coins: number): LessonState {
  const have = known[l.abil] ?? 0;
  if (have >= l.rank) return 'known';
  if (have < l.rank - 1) return 'later';
  if (level < l.level) return 'level';
  return coins < l.cost ? 'coins' : 'open';
}
