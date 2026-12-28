import type { ClassId } from '../../data/types.ts';

/**
 * Ranks, 1 to 20: what somebody has done over here. They make nobody stronger. They bring abilities, points for talents, and
 * the right to make things. What counts is the deeds of a whole life, saved where experience is; the rank follows from them.
 */
export const TOP_RANK = 20;
export const RANK_TITLES = [
  'Castaway', 'Digger', 'Picket', 'Forager', 'Runner', 'Skirmisher', 'Banner Hand', 'Raider', 'Sergeant', 'Pathbreaker',
  'Wagon Captain', 'Siege Hand', 'Lieutenant', 'Warden of the Road', 'Breaker of Gates', 'Captain', 'Marshal', 'Conqueror', 'Terror of the Seat', 'First Across',
] as const;
/** Deeds from one rank to the next. The first ten are an evening, all twenty a week or two of them. */
const step = (rank: number): number => (rank < 10 ? 100 + 70 * (rank - 1) : 800 + 150 * (rank - 10));
const FROM: readonly number[] = Array.from({ length: TOP_RANK }, (_, i) => i).reduce<number[]>((all, i) => [...all, i === 0 ? 0 : all[i - 1]! + step(i)], []);
/** Deeds it takes to have this rank. */
export const deedsFor = (rank: number): number => FROM[Math.max(1, Math.min(TOP_RANK, rank)) - 1]!;
export function rankOf(deeds: number): number { let r = 1; while (r < TOP_RANK && deeds >= FROM[r]!) r++; return r; }
export const titleOf = (rank: number): string => RANK_TITLES[Math.max(1, Math.min(TOP_RANK, rank)) - 1]!;
/** How far to the next one: what has been done of it, and what it takes. Null at the top. */
export function onTheWay(deeds: number): { have: number; need: number } | null { const r = rankOf(deeds); return r >= TOP_RANK ? null : { have: deeds - deedsFor(r), need: deedsFor(r + 1) - deedsFor(r) }; }

/** What things are worth, for whoever had a part in them. War says when. */
export const DEEDS = {
  /** A beast is supper and a hide, not a deed; an old one is a story. */ wild: 2, old: 60,
  kill: 8, elite: 30, champion: 90, boss: 250,
  camp: 80, captain: 200, banner: 300, wagon: 150, raid: 100, load: 6, plot: 40,
} as const;
export type DeedName = keyof typeof DEEDS;

// ── What a rank brings ──────────────────────────────────────────────────────────

/** Which ability at which rank. Two of the first ones belong to the weapon (kits.ts), and change with it; a warrior has five at once, because without a way to get there a caster eats him. */
export const LEARNED_AT: Readonly<Record<ClassId, Readonly<Record<string, number>>>> = {
  warrior: { savage_strike: 1, cleave: 1, shield_bash: 1, shield_slam: 1, rush: 1, put_down: 2, rouse: 3, defensive_stance: 4, taunt: 5, split_plate: 6, grit: 7, hobble: 8, reaping_wheel: 10 },
  mage: { firebolt: 1, meteor: 1, frost_nova: 1, blink: 1, arcane_blast: 2, hush: 3, rime_lance: 4, glass_ward: 5, ember_brand: 6, clear_mind: 7, hoarfrost: 8, lull: 10 },
  ranger: { quick_shot: 1, aimed_shot: 1, poison_arrow: 1, disengage: 1, volley: 2, pinning_shot: 3, rattling_shot: 4, mark_prey: 5, jaw_trap: 6, field_dressing: 8, smoke_pot: 10 },
};
/** Everything is done as well as somebody of level 15 to 19 does it today, from the first day; practice makes nobody hit harder. It makes up for the talents a newcomer has not got yet. */
export const SKILL_RANK = 4;

/** One point a rank up to 10, then one at these. Fifteen in all, as many as at level 19 today. */
const LATE_POINTS = [11, 12, 14, 16, 18, 20];
export const talentPointsAt = (rank: number): number => Math.max(0, Math.min(rank, 10) - 1) + LATE_POINTS.filter((r) => rank >= r).length;
/** The ranks between, which have no point to give, teach how something is made (making.ts). */
export const PATTERN_RANKS: readonly number[] = [3, 5, 7, 9, 13, 15, 17, 19];
