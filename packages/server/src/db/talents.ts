import { MAX_LEVEL, NO_TALENTS, barFrom, buildProblem, type ActionBar, type ClassId, type Talents } from '@frontier/shared';

/** The columns `talents` and `action_bar`, read with the rules of today: trees change, and what was a sound build once may not be one now. */
export function talentsFrom(raw: unknown, classId: ClassId, level: number): { talents: Talents; /** Why they were forgotten. */ problem: string | null } {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length === 0) return { talents: NO_TALENTS, problem: null };
  const problem = buildProblem(classId, Math.min(level, MAX_LEVEL), raw as Talents);
  return problem ? { talents: NO_TALENTS, problem } : { talents: { ...(raw as Talents) }, problem: null };
}

/** Null: they have never touched it. */
export const actionBarFrom = (raw: unknown, classId: ClassId): ActionBar | null => (raw === null || raw === undefined ? null : barFrom(raw, classId));
