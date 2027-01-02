import {
  ABILITIES, AT_HOME, closedDungeon,
  coinText, enderOf, FINDS, goalClosed, goalCountOf, goalOpen, GOODS, holdDef, holdOfGoal, isBehind, isLastWord, isNext, mayOffer, isPast, pagesOf, PEOPLE, PLACES, regionOf, stageOf, talesOf, TALES,
  type ClassId, type InventoryState, type PersonId, type PlaceId, type RegionId, type TaleDef, type TaleGoal, type TaleOffer, type WireTale,
} from '@frontier/shared';
import { nextToMake, shortOf, type PatternDef } from '@frontier/shared/crafts';
import { frontNow, isForUs, isThere } from '@frontier/shared/frontline';
import type { Goal } from './quests.ts';

export type TaleStatus = TaleOffer['status'];
export const taleOf = (id: string): TaleDef | undefined => TALES[id];
export const isTale = (id: string): boolean => id.startsWith('tale:');

/** Nothing to do but to go and see somebody. Such a tale is ready from the moment it is accepted. */
export const isErrand = (d: TaleDef): boolean => d.goals.every(isLastWord);

/** Whoever is sent to "the trainer" wants to know what the trainer is called. */
export const labelFor = (d: TaleDef, label: string, c: ClassId): string => (isErrand(d) && typeof d.ender === 'object' ? `Speak with ${PEOPLE[enderOf(d, c)].name}` : label);
export interface GoalLine { readonly label: string; readonly have: number; readonly of: number; readonly done: boolean; /** Its turn has not come yet, and nobody has spoken of it. */ readonly later: boolean; /** Something else has been decided. */ readonly closed: boolean; /** One of several, and one is enough: the word they share. */ readonly or?: string }
export function goalLines(d: TaleDef, parts: readonly number[] = []): GoalLine[] {
  const stage = stageOf(d, parts);
  return d.goals.map((g, i) => { const of = goalCountOf(g), have = Math.min(of, parts[i] ?? 0); return { label: g.label, have, of, done: have >= of, later: (g.stage ?? 0) > stage, closed: goalClosed(d, parts, i), ...(g.or ? { or: g.or } : {}) }; });
}
/** "3/8", or nothing where there is only one of it. */
export const countText = (l: Pick<GoalLine, 'have' | 'of'>): string => (l.of > 1 ? `${l.have}/${l.of}` : '');

/** Something is left to be brought or told, and the quest says what: it is not done yet. */
export const isOnTheWay = (d: TaleDef): boolean => isErrand(d) || (d.ender !== d.giver && d.goals.some(isLastWord));
/** Who wants to hear of it. One returns to somebody one has been with. */
export const lastWay = (d: TaleDef, c: ClassId): string => d.goals.findLast(isLastWord)?.label ?? `${enderOf(d, c) === d.giver ? 'Return to' : 'Talk to'} ${PEOPLE[enderOf(d, c)].name}`;

/** What somebody says who has nothing more to do with it: it is done, and somebody else wants to hear of it. In the first world he goes on as before. */
export const waitWords = (d: TaleDef, t: WireTale | undefined, c: ClassId): string => (!AT_HOME && t?.status === 'ready' && !isErrand(d) ? `You\'ve done all of it. It\'s ${PEOPLE[enderOf(d, c)].name} who wants to hear.` : d.wait);

/** What to do next, in a few words. */
export function taleTask(t: WireTale, d: TaleDef, c: ClassId, at?: number): string {
  // The wagons have come, and whoever runs the place still sits on one of them: beside it there is nobody yet to be told.
  if (t.status === 'ready' && !AT_HOME && !isErrand(d) && !isThere(enderOf(d, c), frontNow())) return `${PEOPLE[enderOf(d, c)].name} will arrive soon`;
  if (t.status === 'ready') return isErrand(d) ? labelFor(d, d.goals[0]!.label, c) : lastWay(d, c);
  return openLine(t, d, at).label;
}
/** The thing somebody is to make who has been told to make something for himself, and does not know where to begin: the bench opens on it. Null: nobody has. */
export function wantsMade(log: readonly WireTale[], c: ClassId, inv: InventoryState | null): PatternDef | null {
  if (AT_HOME || !inv) return null;
  for (const t of log) { const d = t.status === 'ready' ? undefined : TALES[t.id], g = d?.goals.find((q, i) => q.t === 'war' && q.act === 'made' && !q.plot && goalOpen(d, t.parts, i)); if (g?.t === 'war') return nextToMake(c, inv.gear, inv.bag, inv.goods, g.only)?.pattern ?? null; }
  return null;
}
/** Somebody who is to make something, and has not got the stuff for it: what to begin with, and how far he is. Nothing where the quest names a bench of its own. */
export function makeHint(t: WireTale, d: TaleDef, c: ClassId, inv: InventoryState | null, at?: number): string {
  if (AT_HOME || t.status === 'ready' || !inv) return '';
  const g = d.goals.find((q, i) => (at === undefined || i === at) && q.t === 'war' && q.act === 'made' && !q.plot && goalOpen(d, t.parts, i)), n = g?.t === 'war' ? nextToMake(c, inv.gear, inv.bag, inv.goods, g.only) : null;
  if (!n) return '';
  const word = n.slot === 'weapon' ? 'A weapon' : SLOT_WORDS[n.slot] ?? n.slot;
  return shortOf(n) ? `${word} next: ${n.stuff.filter((s) => s.have < s.need).map((s) => `${s.have} of ${s.need} ${s.name}`).join(', ')}` : `${word} next: you have everything. Go to the crafting bench`;
}
const SLOT_WORDS: Readonly<Record<string, string>> = { chest: 'Something for the chest', legs: 'Something for the legs', head: 'Something for the head', shoulders: 'Something for the shoulders', feet: 'Something for the feet', hands: 'Something for the hands', waist: 'Something for the waist', wrists: 'Something for the wrists' };
/** Whoever is to be walked home waits until one says the word: without it the line said where to, and nothing happened. Null: nobody waits. */
export function waitsForWord(t: WireTale, d: TaleDef): string | null {
  const g = t.status === 'ready' ? undefined : d.goals.find((q, i) => q.t === 'escort' && goalOpen(d, t.parts, i));
  return g?.t === 'escort' ? PEOPLE[g.who].name : null;
}
/** The part of a tale the tracker counts: the one the arrow goes to (`at`), or else the first that is not finished. Where one of several is enough, all of them, for whoever has to decide. */
export function openLine(t: WireTale, d: TaleDef, at?: number): GoalLine {
  const all = goalLines(d, t.parts), open = all.filter((l, i) => !l.done && !l.later && !l.closed && (!isLastWord(d.goals[i]!) || isErrand(d))), first = (at === undefined ? undefined : open.find((l) => l === all[at])) ?? open[0] ?? all[0]!, others = first.or ? open.filter((l) => l !== first && l.or === first.or) : [];
  // Once something has come of one of them, that is what is going on.
  const begun = first.or ? open.find((l) => l.or === first.or && l.have > 0) : undefined;
  return begun ?? (others.length ? { ...first, label: (AT_HOME ? '' : 'Choose one: ') + [first, ...others].map((l, i) => (i || !AT_HOME ? `${i ? 'or ' : ''}${l.label[0]!.toLowerCase()}${l.label.slice(1)}` : l.label)).join(', '), of: 1 } : first);
}

/** Where a goal is, for somebody who has not accepted yet: a name, and how dangerous it is there. */
export function goalWhere(g: TaleGoal, d: TaleDef, c: ClassId): { name: string; band: string } {
  const hold = holdDef(holdOfGoal(g) ?? '');
  if (hold) return { name: hold.name, band: levelBand([hold.level, Math.min(50, hold.level + 1)]) };
  // Who comes for it is as strong as the quest, whatever else lives there.
  if (g.t === 'defend') return { name: PLACES[g.area].name, band: levelBand([g.level, g.level]) };
  if (g.t === 'find' && FINDS[g.id]) { const f = FINDS[g.id]!; return { name: f.name, band: levelBand([f.level, Math.min(50, f.level + 1)]) }; }
  if (g.t === 'war' && (g.act === 'horn' || g.act === 'rare' || g.act === 'mark' || g.act === 'wear' || g.act === 'did')) return { name: 'Anywhere', band: '' };
  const at: PlaceId = g.t === 'talk' ? PEOPLE[g.who ?? enderOf(d, c)].area : g.t === 'escort' ? g.to : 'area' in g ? g.area : PEOPLE[d.giver].area;
  return { name: PLACES[at].name, band: areaBand(at) };
}

/** Enemies that still count for this tale, and things that still do. */
export function wantedBy(t: WireTale, d: TaleDef): { foes: ReadonlySet<string>; things: ReadonlySet<string>; /** Materials that come off a beast: whoever wears one of these counts. */ hides?: ReadonlySet<string> } {
  const foes = new Set<string>(), things = new Set<string>(), hides = new Set<string>();
  if (t.status === 'active') d.goals.forEach((g, i) => {
    if (!goalOpen(d, t.parts, i)) return;
    if (g.t === 'kill' || g.t === 'useOn') for (const e of g.enemies) foes.add(e);
    else if (g.t === 'collect') for (const e of g.from) foes.add(e);
    else if (g.t === 'use' || g.t === 'defend') things.add(g.thing);
    else if (g.t === 'gather') for (const m of g.of) if (m.endsWith('_hide')) hides.add(m);
  });
  return { foes, things, ...(hides.size ? { hides } : {}) };
}

/** Which of its open goals somebody or something like this counts for. */
export function goalAbout(t: WireTale, d: TaleDef, def: string): number | undefined {
  const i = d.goals.findIndex((g, k) => goalOpen(d, t.parts, k) && ((g.t === 'collect' ? g.from : g.t === 'kill' || g.t === 'useOn' ? g.enemies : []) as readonly string[]).concat('thing' in g && g.thing ? [g.thing] : []).includes(def));
  return i < 0 ? undefined : i;
}

/** The nearest of the places the server named. It sorted them when it sent them; since then I have walked. */
export function nearestGoal(goals: readonly Goal[], x: number, z: number): Goal | null {
  let best: Goal | null = null, bd = Infinity;
  for (const g of goals) { const d = Math.hypot(g.x - x, g.z - z) - g.r; if (d < bd) { bd = d; best = g; } }
  return best;
}

/** In the list the pages of the book go by the place alone: whose book it is stands on the card, and in the log. */
export const shortName = (name: string): string => name.replace(/^Once Round: /, '');

/** What comes after what I have just done: whatever is nearest, so that nobody is sent across the country while there is work next door. */
export function nextAfter<T extends { readonly ready: boolean; /** The next page of a country's thread, in hand: it goes on there, and what lies a little nearer by another way can wait. */ readonly leads?: boolean; /** A page of the first evening, in the second world: nothing that happens to lie nearer comes between it and him. */ readonly first?: boolean; readonly goals: readonly Goal[] }>(tasks: readonly T[], x: number, z: number, /** Metres one has to walk there, if somebody knows; else as the crow flies. */ walk: (t: T) => number | null = () => null): T | null {
  const far = (t: T): number => { const g = nearestGoal(t.goals, x, z); return g ? (walk(t) ?? Math.max(0, Math.hypot(g.x - x, g.z - z) - g.r)) * (t.first ? 0.05 : t.leads ? 0.4 : t.ready ? 0.75 : 1) : 1e6; };
  return tasks.reduce<T | null>((a, b) => (a === null || far(b) < far(a) ? b : a), null);
}

const hasOrHad = (me: Pick<TaleLog, 'done' | 'log'>) => (id: string): boolean => me.done.has(id) || me.log.some((t) => t.id === id);
/** Work that is still over my head: it can wait in the log, and no arrow goes there by itself. What has been done is only to be handed in. */
export const isOverMyHead = (t: { readonly d: Pick<TaleDef, 'level'>; readonly ready: boolean }, level: number): boolean => !t.ready && t.d.level >= level + 2;
/** So many levels above it somebody alone can do what is meant for two and more; and a camp of the Host, with ten men and a captain in it, or a dungeon. */
const ABOVE = 2, ABOVE_HOST = 4;
/** Better with a friend, and I am alone: it waits in the log like what is over my head. Whoever wants to go all the same says so, and the arrow goes with him. A page of the thread is never put off for being hard: the story leads there. In the second world the war does: only what is told by the way waits. */
export const waitsForFriends = (t: { readonly d: Pick<TaleDef, 'level' | 'goals' | 'group' | 'hard' | 'page' | 'front'>; readonly ready: boolean }, level: number, alone: boolean, /** So many are with me, myself included: the second world says for how many a thing is. */ us = alone ? 1 : 2): boolean => (t.d.front && !t.ready && !isForUs(t.d.group, us)) || alone && !t.ready && (!t.d.front || t.d.front.aside === true) && level < t.d.level + (t.d.goals.some((g) => g.t === 'hold' || ('inside' in g && g.inside !== undefined)) ? ABOVE_HOST : (t.d.group ?? 1) > 1 || (t.d.hard && !t.d.page) ? ABOVE : -Infinity);
/** The page of the bounds, or of the thread of this country, that somebody has ready for me, and who that is. Null: I have it already, or there is work to be done first. */
export function openPage(me: TaleLog, level: number, country: RegionId | null = null): TaleDef | null {
  const pages = pagesOf(country); if (pages.length === 0) return null;
  // Whoever began before there was a book has some of it behind him already: on from the furthest, to a place where there still is work for somebody like him if there is one, and only then what he has left out.
  const furthest = Math.max(0, ...pages.filter((d) => me.done.has(d.id)).map((d) => d.page!)), open = pages.filter((d) => !me.done.has(d.id) && d.minLevel <= level && !me.log.some((t) => t.id === d.id) && isNext(d, (a) => me.done.has(a), level, hasOrHad(me)) && !isPast(d, level, hasOrHad(me)) && !isBehind(d, hasOrHad(me), level));
  const on = open.filter((d) => d.page! > furthest);
  return on.find((d) => WORK.get(d.id)!.some((t) => !me.done.has(t.id) && !isPast(t, level, hasOrHad(me)))) ?? on[0] ?? open[0] ?? null;
}
/**
 * With nothing left in my log that is for me: who in this country has something, the nearest of those whose work suits my level.
 * The boards have work that never ends and are no reason to cross a country. `country`: null is Briarvale.
 * `within`: only work to be done, and only from somebody no further away than this. `alone`: what is meant for two comes after everything else here.
 * Whoever sends me over the border is asked last, when nobody here has anything left for me. What is only talk can always be asked for (isPast), and the
 * arrow still does not go back four levels for it. 'anywhere': all countries, for whoever has strayed into one that has nothing for him.
 */
export function nextOffer(me: TaleLog, level: number, c: ClassId, country: RegionId | null | 'anywhere', x: number, z: number, within = Infinity, alone = false): TaleDef | null {
  const done = (id: string): boolean => me.done.has(id), has = hasOrHad(me); let best: TaleDef | null = null, least = Infinity;
  for (const d of country === 'anywhere' ? OUTSIDE : byCountry(country)) {
    if (d.page || d.repeat || (d.classId && d.classId !== c) || d.minLevel > level || has(d.id) || isPast(d, level, has) || PEOPLE[d.giver].seen || !isNext(d, done, level, has) || closedDungeon(d)) continue;
    const who = PEOPLE[d.giver], off = isErrand(d) ? 0 : Math.abs(d.level - level), waits = waitsForFriends({ d, ready: false }, level, alone), far = Math.hypot(who.x - x, who.z - z) + (off <= 1 ? 0 : off * 400) + (waits ? ABROAD : 0) + (regionOf(enderOf(d, c)) === regionOf(d.giver) ? 0 : ABROAD * 2);
    if (level >= d.level + WORD_LEVELS && d.goals.every((g) => g.t === 'talk')) continue;
    if (within < Infinity && (waits || isErrand(d) || off > 1 || Math.hypot(who.x - x, who.z - z) > within)) continue;
    if (far < least) { least = far; best = d; }
  }
  return best;
}
/** Further than any country is wide. */
const ABROAD = 1e5;
/** A word to be carried this many levels below me shows me a way I have long gone. */
const WORD_LEVELS = 4;
const OUTSIDE: readonly TaleDef[] = Object.values(TALES).filter((t) => regionOf(t.giver) !== null);
/** By where the one who has it stands, not by whose book it is in: a quest can begin with a neighbour. */
const countries = new Map<RegionId | null, readonly TaleDef[]>();
const byCountry = (r: RegionId | null): readonly TaleDef[] => { let l = countries.get(r); if (!l) countries.set(r, l = Object.values(TALES).filter((t) => regionOf(t.giver) === r)); return l; };
/** What each of them opens where it leads. */
const WORK: ReadonlyMap<string, readonly TaleDef[]> = new Map(Object.values(TALES).filter((d) => d.page).map((d) => [d.id, Object.values(TALES).filter((t) => t.page === undefined && t.after.includes(d.id))]));

/** What work is worth: over there it is deeds, and they make a rank. */
export const gainWords = (n: number): string => `+${n} experience`;
export const rewardWords = (d: TaleDef): string[] => [...(AT_HOME ? [gainWords(d.rewards.xp)] : []), ...(d.rewards.learns ? [ABILITIES[d.rewards.learns]?.name ?? ''] : []), ...(d.rewards.coins || AT_HOME ? [coinText(d.rewards.coins)] : []), ...Object.entries(d.rewards.goods ?? {}).map(([id, n]) => `${n > 1 ? `${n} × ` : ''}${GOODS[id]?.name ?? id}`)];

// ── What people have for me ─────────────────────────────────────────────────────

export interface TaleLog { readonly log: readonly WireTale[]; readonly done: ReadonlySet<string>; readonly resting?: Readonly<Record<string, number>> }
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
  if (me.resting?.[o.id] !== undefined) return 'resting';
  return o.status === 'active' || o.status === 'ready' ? 'available' : o.status;
}

/** Which of them would be offered to me now: in the second world nobody has everything for me at once (shared realm/tables.ts mayOffer). */
export const offersFor = (me: TaleLog, c: ClassId): ((d: TaleDef) => boolean) => (AT_HOME ? () => true : mayOffer(me.done, c, (a) => me.done.has(a), hasOrHad(me), `${c}|${me.done.size}|${me.log.map((t) => t.id).join()}`));

/** What somebody would have over their head, worked out for people too far away to be seen. */
export function markOver(who: PersonId, me: TaleLog, level: number, c: ClassId): 'ready' | 'offer' | 'active' | '' {
  let mark: 'offer' | 'active' | '' = '';
  for (const t of me.log) {
    const d = TALES[t.id];
    if (!d) continue;
    if (t.status === 'ready' && enderOf(d, c) === who) return 'ready';
    if (d.giver === who || enderOf(d, c) === who) mark ||= 'active';
  }
  const may = offersFor(me, c);
  for (const d of talesOf(who)) {
    if (d.giver === who && may(d) && d.minLevel <= level && (!d.classId || d.classId === c) && !me.done.has(d.id) && me.resting?.[d.id] === undefined && !me.log.some((t) => t.id === d.id) && !isPast(d, level, hasOrHad(me)) && !isBehind(d, hasOrHad(me), level) && isNext(d, (a) => me.done.has(a), level, hasOrHad(me)) && !closedDungeon(d)) return 'offer';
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
  // Work from a board is never done for good: it has left the log, and it rests.
  for (const o of before.log) { const d = TALES[o.id]; if (d?.repeat && now.resting?.[o.id] !== undefined && !now.log.some((w) => w.id === o.id)) out.push({ t: 'done', d }); }
  return out;
}

// ── Areas ───────────────────────────────────────────────────────────────────────

/** Nothing in the second world has a level. */
export const levelBand = (l: readonly [number, number] | null): string => (!AT_HOME ? '' : l === null ? 'Safe ground' : l[0] === l[1] ? `Level ${l[0]}` : `Levels ${l[0]} to ${l[1]}`);
export const areaBand = (id: PlaceId): string => levelBand(PLACES[id].levels);
/** In the middle of a sentence: "the Southwood". */
export const areaIn = (id: PlaceId): string => PLACES[id].name.replace(/^The /, 'the ');
