import type { HoldDef, HoldId } from '../war/types.ts';

/** Holds in the words of the old war (shared/war): there are none on the Far Shore. What is fought for there are nodes (rules.ts). */
export interface HoldRow extends Omit<HoldDef, 'feeds'> { from: HoldId | null }
export const FRONT_HOLDS: readonly HoldRow[] = [];
export const frontHoldWays = (): Readonly<Record<string, readonly number[]>> => ({});
