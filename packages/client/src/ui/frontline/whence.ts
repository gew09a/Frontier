import { ABILITIES, PEOPLE, TALES, type PersonId } from '@frontier/shared';
import { lessonOf, taleOfLesson, wayTo, whereFound } from '@frontier/shared/frontline';
import type { TaleLog } from '../logic/tales.ts';

/** Where an ability is to be had that I have not got yet, for the book and wherever it is shown. Null: there is nothing to be said, everybody begins with it or it comes from a talent. */
export interface Whence {
  /** Who, or where. */ readonly where: string;
  /** What he wants for it, or how far I am on the way to it. */ readonly wants: string;
  /** How much of it is done, 0 to 1. */ readonly far: number;
  /** I am at it: it stands in the log, or I have found some of it. */ readonly begun: boolean;
}
export function whence(abil: string, s: { readonly tales: TaleLog; readonly self: { readonly did?: Readonly<Record<string, number>>; readonly known: Readonly<Record<string, number>> } | null }): Whence | null {
  const l = lessonOf(abil);
  if (!l) return null;
  if (l.found) { const w = wayTo(l.found, s.self?.did); return { where: whereFound(l.found), wants: w.have > 0 ? `${w.have} of ${w.need} so far` : 'No trainer teaches this. You have to find it', far: w.have / w.need, begun: w.have > 0 }; }
  const t = l.teacher!, d = TALES[taleOfLesson(abil)], who = PEOPLE[t.who as PersonId], where = `${who.name}, Portal Camp`, mine = s.tales.log.find((x) => x.id === d?.id);
  if (!d) return { where, wants: '', far: 0, begun: false };
  if (t.after && !s.tales.done.has(taleOfLesson(t.after))) return { where, wants: `Learn ${ABILITIES[t.after]!.name} first`, far: 0, begun: false };
  const parts = d.goals.map((g, i) => { const of = 'count' in g ? g.count : 1; return { label: g.label, of, have: mine ? Math.min(of, mine.parts[i] ?? 0) : 0 }; }), far = parts.reduce((n, p) => n + p.have / p.of, 0) / Math.max(1, parts.length);
  return { where, wants: mine ? mine.status === 'ready' ? 'Done. Return to the trainer'.replace('him', HERS.has(t.who) ? 'her' : 'him') : parts.map((p) => `${p.label}: ${p.have} of ${p.of}`).join('. ') : parts.map((p) => `${p.label} (${p.of})`).join(', '), far, begun: mine !== undefined };
}
const HERS: ReadonlySet<string> = new Set(['shore:dorcas', 'shore:agnes', 'front:healer', 'front:smith', 'front:scout']);
