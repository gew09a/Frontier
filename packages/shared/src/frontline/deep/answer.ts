import { DEEP } from './tuning.ts';

/** Who comes when somebody of theirs has got through: by how many of us he has seen. Pure. */
export type AnswerKind = 'patrol' | 'hunters' | 'column' | 'army';
export interface HuntPlan { readonly kind: AnswerKind; readonly men: number; /** Out of so many places at most. */ readonly places: number }
export function answerFor(people: number): HuntPlan {
  const n = Math.max(1, Math.round(people)), a = DEEP.answer; let kind: AnswerKind = 'patrol'; for (const k of ['patrol', 'hunters', 'column', 'army'] as const) if (n >= a[k].from) kind = k;
  const { least, each, most, places } = a[kind]; return { kind, men: Math.min(most, Math.round(least + each * (n - a[kind].from))), places };
}
export interface Sender<T> { readonly id: T; /** So many could go. */ readonly spare: number; /** Metres on foot to where we were seen. */ readonly far: number }
/**
 * Who sends how many: the nearest place all of them, if it has so many; else what it has, and the next one the rest. Nobody comes from places that are too far
 * off or hardly manned, so an answer may turn out smaller than it should be: men are not without end.
 */
export function sendersFor<T>(a: HuntPlan, from: readonly Sender<T>[]): { id: T; men: number; far: number }[] {
  const out: { id: T; men: number; far: number }[] = []; let left = a.men;
  // An army is drawn together: no single place gives all of it as long as there is another.
  const cap = a.places > 1 ? Math.ceil(a.men * DEEP.answer.share) : a.men;
  for (const s of [...from].filter((q) => q.spare >= 3 && q.far <= DEEP.answer.reach).sort((x, y) => x.far - y.far)) { if (left <= 0 || out.length >= a.places) break; const men = Math.min(left, cap, s.spare); out.push({ id: s.id, men, far: s.far }); left -= men; }
  // What is still missing the first of them give, if they have it.
  for (const o of out) { if (left <= 0) break; const s = from.find((q) => q.id === o.id)!, more = Math.min(left, s.spare - o.men); if (more > 0) { o.men += more; left -= more; } }
  return out;
}
/** When they set out, so that nobody is there sooner than he should be: ms from now. */
export const setsOutIn = (far: number): number => Math.max(DEEP.answer.musterMs, DEEP.answer.soonestMs - (far / DEEP.answer.mps) * 1000);
/** Who walks in it: the `i`th of them. Hounds with the hunters, somebody who leads with the large ones. */
export type HuntRole = 'foot' | 'shot' | 'beast' | 'caster' | 'heavy' | 'lead';
const RANKS: Readonly<Record<AnswerKind, readonly HuntRole[]>> = {
  patrol: ['foot', 'shot', 'foot', 'foot', 'caster'], hunters: ['lead', 'beast', 'foot', 'beast', 'shot', 'foot', 'beast', 'foot', 'shot', 'caster'],
  column: ['lead', 'foot', 'foot', 'shot', 'heavy', 'foot', 'foot', 'caster', 'foot', 'shot', 'beast', 'foot'], army: ['lead', 'foot', 'foot', 'foot', 'shot', 'heavy', 'foot', 'shot', 'caster', 'foot', 'foot', 'beast'],
};
export const roleIn = (kind: AnswerKind, i: number): HuntRole => { const l = RANKS[kind]; return i > 0 && l[i % l.length] === 'lead' ? 'foot' : l[i % l.length]!; };
