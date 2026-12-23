import type { AuraDef } from '../data/types.ts';

/** What one takes along from a place that is doing well. */
const good = (id: string, name: string, desc: string, minutes: number, more: Partial<AuraDef>): AuraDef => ({ id, name, desc, school: 'holy', harmful: false, durationMs: minutes * 60_000, maxStacks: 1, ...more });
export const CIVIC_AURAS: readonly AuraDef[] = [
  good('blessed', 'Blessed', 'Damage taken reduced by 5%.', 30, { damageTakenMult: 0.95 }),
  good('blessed_long', 'Blessed', 'Damage taken reduced by 5%.', 60, { damageTakenMult: 0.95 }),
  good('at_home', 'A Night at Home', 'Experience from kills increased by 25%.', 30, { xpMult: 1.25 }),
];
