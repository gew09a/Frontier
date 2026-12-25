import { exp } from '../exact.ts';
import { STAGES, STAGE_DEFS, TOP_STAGE, stageDef, stageFor, type Stage } from './stages.ts';
import type { Deed, SettlementState } from './types.ts';

/**
 * Growth. Whatever is done in the country of a settlement counts for it. Three things keep it honest: what one
 * person does in a day counts less and less, many hands count for more than one busy pair, and a place that
 * nobody visits any more empties again, slowly.
 */
export const DAY_MS = 86_400_000;

/** What a deed is worth. */
export const ACTIVITY = {
  kill: 1, elite: 4, champion: 12, boss: 40,
  /** A tale told to its end, or a task from the board. */
  quest: 20, task: 18,
  /** First time somewhere. */
  discovery: 8,
  /** Walking over ground one has not walked on today. */
  explore: 1.5,
  delivery: 16,
  /** For whoever makes things, once that exists. */
  craft: 2,
} as const;
export type ActivityKind = keyof typeof ACTIVITY;

/** Points for one deed. Nobody builds a town by stepping on rats: enemies far below somebody's level count a tenth. */
export function worthOf(kind: ActivityKind, o: { level?: number; foe?: number } = {}): number {
  const base = ACTIVITY[kind];
  return (kind === 'kill' || kind === 'elite' || kind === 'champion') && o.level !== undefined && o.foe !== undefined && o.level - o.foe > 7 ? base * 0.1 : base;
}

/** What one person's day is worth: all of the first 300 points, half of the next, then a quarter, then a tenth. */
const DAY_BANDS: readonly (readonly [upTo: number, share: number])[] = [[300, 1], [600, 0.5], [1200, 0.25], [Infinity, 0.1]];
/** How much of `points` counts for somebody who has gathered `today` already. */
export function countsToday(today: number, points: number): number {
  let at = today, left = points, out = 0;
  for (const [upTo, share] of DAY_BANDS) {
    const take = Math.min(left, Math.max(0, upTo - at));
    out += take * share; at += take; left -= take;
    if (left <= 0) break;
  }
  return out;
}

/** How many days back somebody still counts as one of the many hands. */
export const CROWD_DAYS = 7;
/** Many hands: every further person of the last week makes everybody's work count for more, up to two and a half times. */
export const crowdFactor = (hands: number): number => Math.min(2.5, 1 + 0.12 * Math.max(0, hands - 1));
export function handsOf(deeds: Iterable<Deed>, day: number): number {
  let n = 0;
  for (const d of deeds) if (day - d.day < CROWD_DAYS) n++;
  return n;
}

/** High taxes keep people away, none at all draws them. */
export const taxFactor = (tax: number, fountain: boolean): number => 1.05 - 0.01 * Math.max(0, tax - (fountain ? 4 : 0));
const has = (s: SettlementState, kind: string): boolean => s.built.some((b) => b.kind === kind && !b.shut && !b.harmed);
export const isOpen = (s: SettlementState, kind: SettlementState['built'][number]['kind']): boolean => has(s, kind);

/** What everything about the place itself makes of a point. */
export const growthFactor = (s: SettlementState): number => (has(s, 'well') ? 1.05 : 1) * (has(s, 'statue') ? 1.05 : 1) * (s.steward ? taxFactor(s.tax, has(s, 'fountain')) : 1);

/** Another place, as growth sees it. */
export interface Neighbour { id: string; stage: Stage; /** Metres of easy going between the two. */ away: number }

/** The biggest this place may become while its neighbours are what they are, and who is in the way of more. */
export function stageCap(near: readonly Neighbour[]): { cap: Stage; by: string | null } {
  let by: string | null = null;
  for (let t = TOP_STAGE; t >= 1; t--) {
    // A pair is judged by the smaller of the two: a city beside a metropolis is two cities too close.
    const blocker = near.find((o) => o.away < STAGE_DEFS[Math.min(t, o.stage)]!.apart);
    if (!blocker) return { cap: t as Stage, by };
    by = blocker.id;
  }
  return { cap: 0, by };
}
/** Everybody would rather live in the bigger place next door: a sixth less for every stage it is ahead, within its own distance. */
export function shadeOf(stage: Stage, near: readonly Neighbour[]): number {
  let f = 1;
  for (const o of near) if (o.stage > stage && o.stage >= 4 && o.away < STAGE_DEFS[o.stage]!.apart) f *= Math.max(0.5, 1 - 0.16 * (o.stage - stage));
  return Math.max(0.3, f);
}

export interface Credit { /** Points that counted for the settlement. */ gained: number; /** Points it could not use, because a bigger neighbour holds it down; half of them go to that one. */ spill: number; cappedBy: string | null; up: Stage | null }

/** Somebody has done something in its country. Changes `s` and `deed`. */
export function credit(s: SettlementState, deed: Deed, points: number, day: number, hands: number, near: readonly Neighbour[]): Credit {
  if (deed.day !== day) { deed.day = day; deed.today = 0; }
  const mine = countsToday(deed.today, points);
  deed.today += points;
  deed.total += mine;
  const gained = mine * crowdFactor(hands) * growthFactor(s) * shadeOf(s.stage, near);
  const { cap, by } = stageCap(near), before = s.stage, room = cap >= TOP_STAGE ? Infinity : STAGE_DEFS[cap + 1]!.xp;
  s.pulse += gained / PULSE_DAYS;
  const to = Math.max(s.xp, Math.min(room, s.xp + gained)), spill = s.xp + gained - to;
  s.xp = to;
  s.stage = Math.max(s.stage, Math.min(cap, stageFor(s.xp))) as Stage;
  s.peak = Math.max(s.peak, s.stage) as Stage;
  return { gained: gained - spill, spill, cappedBy: spill > 0 ? by : null, up: s.stage > before ? s.stage : null };
}

/** How long it takes a place to notice that nobody comes any more. */
const PULSE_DAYS = 4;
/** Share of its points that a forgotten place loses a day. */
export const DECAY_PER_DAY = 0.03;
/** A stage is only lost well below where it was won, or a place would change its mind every evening. */
export const KEEP_SHARE = 0.8;
/** How much of its life a place has, 0 to 1: what is done there against what it takes. */
export const liveliness = (s: Pick<SettlementState, 'pulse' | 'stage'>): number => { const need = stageDef(s.stage).lively; return need === 0 ? 1 : Math.min(1, s.pulse / need); };

/** Time passes. Returns the stage it fell to, if it fell. In steps of a day at most: whoever skips weeks calls it often. */
export function decay(s: SettlementState, days: number): Stage | null {
  // The mean of what is left of the pulse over the step, so that many small steps and one long one agree.
  const before = s.pulse;
  s.pulse *= exp(-days / PULSE_DAYS);
  if (s.xp <= 0) return null;
  const life = liveliness({ stage: s.stage, pulse: (before + s.pulse) / 2 });
  s.xp *= exp(-DECAY_PER_DAY * (1 - life) * days);
  const floor = STAGE_DEFS[s.stage]!.xp * KEEP_SHARE;
  if (s.stage === 0 || s.xp >= floor) { if (s.stage === 0 && s.xp < 0.5) s.xp = 0; return null; }
  s.stage = Math.max(0, s.stage - 1) as Stage;
  return s.stage;
}

/** Dev and tests: put it at a stage as if it had grown there. */
export function setStage(s: SettlementState, stage: Stage): void {
  s.xp = STAGE_DEFS[stage]!.xp;
  s.stage = stage;
  s.peak = STAGES[Math.max(s.peak, stage)]!;
  s.pulse = Math.max(s.pulse, stageDef(stage).lively);
}
