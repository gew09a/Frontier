import type { Grade } from './gear/strength.ts';
import type { FrontFoeId } from './foes.ts';
import { aheadOf } from './theatre.ts';
import type { FrontPlan, LandId } from './types.ts';

/**
 * What whoever fights in this war has on, as far as the server has a say in it: whose colours, and how much of it. It goes over the wire
 * where a player's clothes go (`EntityFull.gear`), as one word, `kit`: `<land>/<much>` for the Vhar, `ours/<much>` for our soldiers.
 * What that looks like, rank by rank, is the page's affair (client render/frontline/wear).
 */
export type Much = 0 | 1 | 2;
export type Kit = Readonly<{ kit: string }>;
const made = new Map<string, Kit>();
/** The same object for the same answer: snapshots compare by reference. */
const worn = (side: string, much: Much): Kit => { const kit = `${side}/${much}`; let w = made.get(kit); if (!w) made.set(kit, w = { kit }); return w; };

/** A border nobody has a name for on the other side yet. */
const BEYOND = 'beyond';
/** Whoever has marched in from the next land has that land's colours on, wherever he stands now. */
const FROM_AHEAD: ReadonlySet<string> = new Set<FrontFoeId>(['front:shield']);
/** `tier`: how alert the place is, 0 to 3; `ready`: how awake. A man who has heard the bell puts on more than one who has not. */
export const wornBy = (plan: FrontPlan, land: LandId, foe: string, tier: number, ready = 0): Kit => worn(FROM_AHEAD.has(foe) ? aheadOf(plan, land)[0]?.id ?? BEYOND : land, Math.max(0, Math.min(2, Math.max(tier, ready - 1))) as Much);
/** Our soldiers wear what has been handed in for them (gear/armoury.ts): the camp's own, something better, the best there is. */
export const wornIn = (grade: Grade): Kit => worn('ours', grade === 'crude' ? 0 : grade === 'plain' || grade === 'good' ? 1 : 2);
/** Bodies of our soldiers: with a spear, with a sword and a lamp, with a bill and a lamp. */
export const SOLDIER_BODIES = ['ours.spear', 'ours.sword', 'ours.spear', 'ours.bill'] as const;
