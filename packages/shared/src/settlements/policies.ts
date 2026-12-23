import type { BuildingId } from './buildings.ts';
import type { Stage } from './stages.ts';

/** What a place is known for. Each line has three steps; how many a place can hold grows with it. */
export type Track = 'trade' | 'war' | 'faith' | 'lore';
export interface TrackDef { id: Track; name: string; /** Has to be open. */ needs: BuildingId; /** What it gives everybody in its country, step by step. */ steps: readonly [string, string, string] }

export const TRACKS: Readonly<Record<Track, TrackDef>> = {
  trade: { id: 'trade', name: 'Trade', needs: 'market', steps: ['Coins from enemies +5%. Coaches and ships cost a quarter less.', 'Coins from enemies +10%. Coaches and ships at half price.', 'Coins from enemies +15%. Coaches and ships are free for citizens.'] },
  war: { id: 'war', name: 'Arms', needs: 'watch', steps: ['Damage to enemies +2%.', 'Damage to enemies +4%. Guards walk the streets as well.', 'Damage to enemies +6%. Guards strike harder.'] },
  faith: { id: 'faith', name: 'Faith', needs: 'chapel', steps: ['Blessings last twice as long.', 'Blessings last twice as long, and health returns a quarter faster out of combat.', 'Whoever comes back from the dead here comes back blessed.'] },
  lore: { id: 'lore', name: 'Lore', needs: 'drillhall', steps: ['Experience from enemies +3%.', 'Experience from enemies +6%.', 'Experience from enemies +9%.'] },
};
export const TRACK_IDS = Object.keys(TRACKS) as Track[];
export const TOP_STEP = 3;

/** Steps in all that a place of this size can hold. */
export const policyRoom = (stage: Stage, seat: boolean): number => Math.max(0, stage - 3) + (seat ? 1 : 0);
export const stepsTaken = (policy: Readonly<Partial<Record<Track, number>>>): number => Object.values(policy).reduce((a, b) => a + b, 0);
/** Copper and minutes for the next step. */
export const studyCost = (step: number): { cost: number; minutes: number } => ({ cost: [15_000, 45_000, 120_000][step - 1] ?? 120_000, minutes: [20, 60, 150][step - 1] ?? 150 });

/** What the policies of the place whose country one stands in are worth to them. */
export interface Boons { coins: number; damage: number; xp: number; regen: number; bless: number; fares: number }
export const NO_BOONS: Boons = { coins: 1, damage: 1, xp: 1, regen: 1, bless: 1, fares: 1 };
export function boonsOf(policy: Readonly<Partial<Record<Track, number>>>): Boons {
  const { trade = 0, war = 0, faith = 0, lore = 0 } = policy;
  return { coins: 1 + 0.05 * trade, damage: 1 + 0.02 * war, xp: 1 + 0.03 * lore, regen: faith >= 2 ? 1.25 : 1, bless: faith >= 1 ? 2 : 1, fares: [1, 0.75, 0.5, 0.5][trade]! };
}
