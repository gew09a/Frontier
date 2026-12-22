import {
  AREAS, coinText, enderOf, goalCountOf, GOODS, PEOPLE, TALES, TALE_IDS,
  type AreaId, type ClassId, type PersonId, type TaleDef, type TaleGoal, type TaleOffer, type WireTale,
} from '@frontier/shared';
import type { Goal } from './quests.ts';

export type TaleStatus = TaleOffer['status'];
export const taleOf = (id: string): TaleDef | undefined => TALES[id];
export const isTale = (id: string): boolean => id.startsWith('tale:');

/** Nothing to do but to go and see somebody. Such a tale is ready from the moment it is accepted. */
export const isErrand = (d: TaleDef): boolean => d.goals.every((g) => g.t === 'talk');

export interface GoalLine { readonly label: string; readonly have: number; readonly of: number; readonly done: boolean }
export function goalLines(d: TaleDef, parts: readonly number[] = []): GoalLine[] {
  return d.goals.map((g, i) => { const of = goalCountOf(g), have = Math.min(of, parts[i] ?? 0); return { label: g.label, have, of, done: have >= of }; });
}
/** "3/8", or nothing where there is only one of it. */
export const countText = (l: Pick<GoalLine, 'have' | 'of'>): string => (l.of > 1 ? `${l.have}/${l.of}` : '');

/** What to do next, in a few words. */
export function taleTask(t: WireTale, d: TaleDef, c: ClassId): string {
  if (t.status === 'ready') return isErrand(d) ? d.goals[0]!.label : `Return to ${PEOPLE[enderOf(d, c)].name}`;
  return (goalLines(d, t.parts).find((l) => !l.done) ?? goalLines(d, t.parts)[0]!).label;
}
/** The part of a tale the tracker counts: the first that is not finished. */
export const openLine = (t: WireTale, d: TaleDef): GoalLine => { const all = goalLines(d, t.parts); return all.find((l) => !l.done) ?? all[0]!; };

/** Where a goal is, for somebody who has not accepted yet. */
export const goalPlace = (g: TaleGoal, d: TaleDef, c: ClassId): AreaId => (g.t === 'talk' ? PEOPLE[enderOf(d, c)].area : g.area);

/** Enemies that still count for this tale, and things that still do. */
export function wantedBy(t: WireTale, d: TaleDef): { foes: ReadonlySet<string>; things: ReadonlySet<string> } {
  const foes = new Set<string>(), things = new Set<string>();
  if (t.status === 'active') d.goals.forEach((g, i) => {
    if ((t.parts[i] ?? 0) >= goalCountOf(g)) return;
    if (g.t === 'kill') for (const e of g.enemies) foes.add(e);
    else if (g.t === 'collect') for (const e of g.from) foes.add(e);
    else if (g.t === 'use') things.add(g.thing);
  });
  return { foes, things };
}

/** The nearest of the places the server named. It sorted them when it sent them; since then I have walked. */
export function nearestGoal(goals: readonly Goal[], x: number, z: number): Goal | null {
  let best: Goal | null = null, bd = Infinity;
  for (const g of goals) { const d = Math.hypot(g.x - x, g.z - z) - g.r; if (d < bd) { bd = d; best = g; } }
  return best;
}

export const rewardWords = (d: TaleDef): string[] => [`+${d.rewards.xp} experience`, coinText(d.rewards.coins), ...Object.entries(d.rewards.goods ?? {}).map(([id, n]) => `${n > 1 ? `${n} × ` : ''}${GOODS[id]?.name ?? id}`)];

// ── What people have for me ─────────────────────────────────────────────────────

export interface TaleLog { readonly log: readonly WireTale[]; readonly done: ReadonlySet<string> }
/**
 * How things stand between me and this person about a tale. Null: nothing left to say about it.
 * `logIsNewer`: my log has changed since they answered. An answer comes a moment before the log it
 * is about, so until then their word is the newest there is.
 */
export function taleStatus(o: TaleOffer, me: TaleLog, logIsNewer: boolean): TaleStatus | null {
  if (!logIsNewer) return o.status;
  if (me.done.has(o.id)) return null;
  const mine = me.log.find((t) => t.id === o.id);
  // They only call it ready where it can be handed in; my log does not know where I am standing.
  if (mine) return mine.status === 'ready' && o.status === 'active' ? 'active' : mine.status;
  return o.status === 'active' || o.status === 'ready' ? 'available' : o.status;
}

/** What somebody would have over their head, worked out for people too far away to be seen. */
export function markOver(who: PersonId, me: TaleLog, level: number, c: ClassId): 'ready' | 'offer' | 'active' | '' {
  let mark: 'offer' | 'active' | '' = '';
  for (const t of me.log) {
    const d = TALES[t.id];
    if (!d) continue;
    if (t.status === 'ready' && enderOf(d, c) === who) return 'ready';
    if (d.giver === who || enderOf(d, c) === who) mark ||= 'active';
  }
  for (const id of TALE_IDS) {
    const d = TALES[id]!;
    if (d.giver === who && d.minLevel <= level && !me.done.has(id) && !me.log.some((t) => t.id === id) && d.after.every((a) => me.done.has(a))) return 'offer';
  }
  return mark;
}

// ── News from the log ───────────────────────────────────────────────────────────

export type TaleNews =
  | { t: 'taken'; w: WireTale; d: TaleDef }
  | { t: 'progress'; w: WireTale; d: TaleDef; line: GoalLine }
  | { t: 'ready'; w: WireTale; d: TaleDef }
  | { t: 'done'; d: TaleDef };
export function taleNews(before: TaleLog, now: TaleLog): TaleNews[] {
  const out: TaleNews[] = [];
  for (const w of now.log) {
    const d = TALES[w.id], old = before.log.find((o) => o.id === w.id);
    if (!d) continue;
    if (!old) { out.push({ t: 'taken', w, d }); continue; }
    if (w.status === 'ready' && old.status !== 'ready') { out.push({ t: 'ready', w, d }); continue; }
    const i = w.parts.findIndex((n, k) => n > (old.parts[k] ?? 0));
    if (i >= 0) out.push({ t: 'progress', w, d, line: goalLines(d, w.parts)[i]! });
  }
  for (const id of now.done) { const d = TALES[id]; if (d && !before.done.has(id) && before.log.some((o) => o.id === id)) out.push({ t: 'done', d }); }
  return out;
}

// ── Areas ───────────────────────────────────────────────────────────────────────

export const levelBand = (l: readonly [number, number] | null): string => (l === null ? 'Safe ground' : l[0] === l[1] ? `Level ${l[0]}` : `Levels ${l[0]} to ${l[1]}`);
export const areaBand = (id: AreaId): string => levelBand(AREAS[id].levels);
/** In the middle of a sentence: "the Southwood". */
export const areaIn = (id: AreaId): string => AREAS[id].name.replace(/^The /, 'the ');
