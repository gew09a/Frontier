import { AT_HOME, FIRST_TALENT_LEVEL } from '@frontier/shared';
import { pointsOf, powerOf } from '@frontier/shared/frontline';

/** What lessons and talents go by: the level, or in the second world the points one has had out of what one has done for the first time. There are no levels there. */
interface Who { readonly me: { readonly level: number } | null; readonly self: { readonly xp: number; readonly xpNext: number; readonly did?: Readonly<Record<string, number>> } | null }
export const schooling = (s: Who): number => (AT_HOME ? s.me?.level ?? 1 : pointsOf(s.self?.did));
/** A person as a tooltip and a window call him. */
export const callOf = (s: Who, className: string): string => (AT_HOME ? `Level ${s.me?.level ?? 1} ${className}` : `${className}, power ${powerOf(s.me?.level ?? 12)}`);
/** How far to the next level, and what it takes in all. Null at the top, and where there are none. */
export const wayOn = (s: Who): { have: number; need: number } | null => (AT_HOME && s.self && s.self.xpNext > 0 ? { have: s.self.xp, need: s.self.xpNext } : null);
export const givesPoint = (step: number): boolean => step >= FIRST_TALENT_LEVEL;
