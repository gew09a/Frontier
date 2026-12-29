import { AT_HOME, FIRST_TALENT_LEVEL } from '@frontier/shared';
import { onTheWay, powerOf, rankOf, talentPointsAt, titleOf } from '@frontier/shared/frontline';

/** What lessons and talents go by: the level, or in the second world the rank, which comes of deeds. */
interface Who { readonly me: { readonly level: number } | null; readonly self: { readonly xp: number; readonly xpNext: number } | null }
export const schooling = (s: Who): number => (AT_HOME ? s.me?.level ?? 1 : rankOf(s.self?.xp ?? 0));
/** "Level 12", "Rank 3". */
export const STEP_WORD = AT_HOME ? 'Level' : 'Rank';
/** A person as a tooltip and a window call him. */
export const callOf = (s: Who, className: string): string => (AT_HOME ? `Level ${s.me?.level ?? 1} ${className}` : `${titleOf(rankOf(s.self?.xp ?? 0))}, ${className}, power ${powerOf(s.me?.level ?? 12)}`);
/** How far to the next step, and what it takes in all. Null at the top. */
export const wayOn = (s: Who): { have: number; need: number } | null => (!s.self ? null : AT_HOME ? (s.self.xpNext > 0 ? { have: s.self.xp, need: s.self.xpNext } : null) : onTheWay(s.self.xp));
export const givesPoint = (step: number): boolean => (AT_HOME ? step >= FIRST_TALENT_LEVEL : talentPointsAt(step) > talentPointsAt(step - 1));
