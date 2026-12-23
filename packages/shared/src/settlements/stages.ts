/** How a settlement grows: its stages, what it takes to reach and to keep them, and how far each one is felt. */

/** 0 Wild ground, 1 Campfire, 2 Camp, 3 Hamlet, 4 Village, 5 Town, 6 City, 7 Metropolis */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const STAGES: readonly Stage[] = [0, 1, 2, 3, 4, 5, 6, 7];
export const TOP_STAGE = 7;

export interface StageDef {
  name: string;
  /** With an article, for sentences. */
  a: string;
  /** Points it takes, counted from the very first fire. */
  xp: number;
  /** Points a day that keep it as it is. With less, people begin to leave. */
  lively: number;
  /** How far one can walk from the square and still be in its country, in metres of easy going. */
  reach: number;
  /** Two places of this size have to be this far apart, in metres of easy going. */
  apart: number;
  /** Families, for taxes and for the window. */
  residents: number;
  /** Houses that stand, without what the steward builds. */
  houses: number;
  /** What a claim costs, and what the place costs a day, in copper. */
  claim: number; upkeep: number;
  /** Works that may be under way at once. */
  works: number;
}

const stage = (name: string, xp: number, lively: number, reach: number, apart: number, residents: number, houses: number, claim: number, upkeep: number, works: number): StageDef =>
  ({ name, a: `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`, xp, lively, reach, apart, residents, houses, claim, upkeep, works });

/**
 * One person alone gathers some 250 points in an hour of play (see ACTIVITY), so an evening is worth a hamlet
 * and a week of evenings a village. A city takes a handful of people who mean it, a metropolis a crowd.
 */
export const STAGE_DEFS: readonly StageDef[] = [
  stage('Wild ground', 0, 0, 420, 0, 0, 0, 0, 0, 0),
  stage('Campfire', 20, 3, 460, 0, 0, 0, 0, 0, 0),
  stage('Camp', 90, 10, 520, 0, 7, 0, 0, 0, 0),
  stage('Hamlet', 240, 25, 640, 420, 34, 8, 6_000, 120, 1),
  stage('Village', 1_500, 90, 860, 620, 130, 24, 20_000, 500, 1),
  stage('Town', 8_000, 350, 1_150, 1_050, 460, 62, 80_000, 2_200, 2),
  stage('City', 90_000, 1_400, 1_550, 2_300, 1_700, 140, 300_000, 8_000, 2),
  stage('Metropolis', 500_000, 6_000, 2_100, 4_600, 5_200, 250, 1_000_000, 26_000, 3),
];
export const stageDef = (s: Stage): StageDef => STAGE_DEFS[s]!;
export const stageName = (s: Stage): string => STAGE_DEFS[s]!.name;

/** The stage that many points are worth. */
export function stageFor(xp: number): Stage {
  let s: Stage = 0;
  for (const k of STAGES) if (xp >= STAGE_DEFS[k]!.xp) s = k;
  return s;
}
/** Points between this stage and the next, and how far along it is, 0 to 1. */
export function progressOf(xp: number, s: Stage): { have: number; need: number; share: number } {
  if (s >= TOP_STAGE) return { have: 0, need: 0, share: 1 };
  const from = STAGE_DEFS[s]!.xp, need = STAGE_DEFS[s + 1]!.xp - from, have = Math.max(0, Math.min(need, xp - from));
  return { have, need, share: have / need };
}
