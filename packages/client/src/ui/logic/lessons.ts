import { ABILITIES, LESSONS, lessonState, RANK_NAMES, type ClassId, type Known, type Lesson, type PlayerAbilityDef } from '@frontier/shared';
import { numbersOf, type PowerView } from './abilityText.ts';

export interface LessonRow {
  readonly lesson: Lesson;
  readonly def: PlayerAbilityDef;
  /** open: now. coins: only the money is missing. level: later. */
  readonly state: 'open' | 'coins' | 'level';
}

/** One row per ability, with the lesson that comes next for it: first what can be learned now, then the rest by level. */
export function lessonRows(c: ClassId, known: Known, level: number, coins: number): { now: LessonRow[]; later: LessonRow[] } {
  const now: LessonRow[] = [], later: LessonRow[] = [], had = new Set<string>();
  for (const lesson of LESSONS[c]) {
    const state = lessonState(lesson, known, level, coins), def = ABILITIES[lesson.abil];
    if (!def || state === 'known' || state === 'later' || had.has(lesson.abil)) continue;
    had.add(lesson.abil);
    (state === 'level' ? later : now).push({ lesson, def, state });
  }
  // Something new before more of the same; what I can pay for before what I cannot.
  now.sort((a, b) => Number(a.state === 'coins') - Number(b.state === 'coins') || a.lesson.rank - b.lesson.rank || a.lesson.level - b.lesson.level || a.lesson.cost - b.lesson.cost);
  later.sort((a, b) => a.lesson.level - b.lesson.level || a.lesson.rank - b.lesson.rank);
  return { now, later };
}

/** "Cleave II". A first rank needs no number. */
export const lessonName = (l: Pick<Lesson, 'abil' | 'rank'>): string => `${ABILITIES[l.abil]?.name ?? l.abil}${l.rank > 1 ? ` ${RANK_NAMES[l.rank]}` : ''}`;

export interface Gain { readonly what: string; readonly now: string; readonly then: string }
/** What a better rank changes, in the learner's own numbers. */
export function gainsOf(l: Lesson, s: Omit<PowerView, 'rank'>): Gain[] {
  const def = ABILITIES[l.abil];
  if (!def) return [];
  const a = numbersOf(def, { ...s, rank: l.rank - 1 }), b = numbersOf(def, { ...s, rank: l.rank }), out: Gain[] = [];
  if (a.dmg && b.dmg) out.push({ what: 'Damage', now: a.dmg, then: b.dmg });
  if (a.heal && b.heal) out.push({ what: 'Healing', now: a.heal, then: b.heal });
  if (a.ward && b.ward) out.push({ what: 'Ward', now: a.ward, then: b.ward });
  if (a.over && b.over) out.push({ what: `${a.over.kind === 'heal' ? 'Healing' : 'Damage'} over time`, now: String(a.over.total), then: String(b.over.total) });
  return out;
}

/** Lessons that open at exactly this level and that I could take. */
export const newLessons = (c: ClassId, known: Known, level: number): Lesson[] => LESSONS[c].filter((l) => l.level === level && lessonState(l, known, level, Infinity) === 'open');

export type SlotLesson = { readonly t: 'later'; readonly level: number } | { readonly t: 'now'; readonly cost: number } | null;
/** An ability I do not have yet: when its trainer will teach it. Null: known, or nobody teaches it. */
export function slotLesson(c: ClassId, known: Known, abil: string, level: number): SlotLesson {
  if (known[abil]) return null;
  const l = LESSONS[c].find((x) => x.abil === abil && x.rank === 1);
  return !l ? null : level < l.level ? { t: 'later', level: l.level } : { t: 'now', cost: l.cost };
}
/** The next rank of something I know, or null at the top and for what never gets better. */
export const nextRank = (c: ClassId, known: Known, abil: string): Lesson | null => { const r = known[abil] ?? 0; return r > 0 ? LESSONS[c].find((l) => l.abil === abil && l.rank === r + 1) ?? null : null; };
