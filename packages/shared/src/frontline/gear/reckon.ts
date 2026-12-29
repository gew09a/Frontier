import type { ClassId } from '../../data/types.ts';
import { KIND_HOURS, TAKES, TOGETHER, add, haveOf, isMet, kindsDid, type Ask, type Did, type DidLog } from './did.ts';
import { FIRSTS, MOST_POINTS, isDone, pointsOf } from './firsts.ts';
import { lessonsFor, type Bring, type Lesson, type Way } from './learning.ts';

/**
 * How long it takes until somebody has learned everything there is, and until he has his points: reckoned, not measured. He is one who knows
 * where things are, wastes a fifth of his time, and always goes for whatever is nearest. It stands on three guesses, each in one place: how
 * long one of a thing takes (TAKES in did.ts), what one has to wear for it (WEARS), and how fast people come by what they wear (the pace of
 * DESIGN: a plain outfit after five hours, the good one after forty). `WORLD=frontline npx tsx scripts/frontline/learning.ts` prints it.
 * Nobody but that script and a test asks for this: the game goes by what somebody has done, never by the clock.
 */
/** Power (100 to 170) in which one goes for it. */
const WEARS: Readonly<Record<Did, number>> = {
  beast: 100, old: 128, great: 130, country: 104, cave: 116, hall: 126, cache: 108, own_camp: 102, night_out: 110,
  vhar: 118, fought: 118, hound: 116, singer: 122, mailed: 128, picket: 120, camp: 126, captain: 132, warlord: 150, ward: 132, banner: 128, defended: 126, raid: 120, gate: 118, wide_gate: 130, den: 124, ruin: 130,
  made: 100, masterpiece: 112, marked: 135, load: 100, build: 100, gave: 100, spare: 112, wagon: 112, helped: 118, horn: 110, mastered: 100,
};
const PACE: readonly (readonly [hours: number, power: number])[] = [[0, 100], [0.7, 108], [5, 120], [15, 130], [40, 150], [100, 170]];
/** What somebody wears after so many hours, as far as anybody can say today. */
export const powerAfter = (t: number): number => { const i = PACE.findIndex(([h]) => h > t); if (i < 0) return PACE.at(-1)![1]; const [a, p] = PACE[i - 1]!, [b, q] = PACE[i]!; return p + ((q - p) * (t - a)) / (b - a); };
/** Hours for one piece of stuff, by its step, and what one has to wear to fetch it. The first three as the pace of gear reckons them (gear/pace.ts), the last a guess. */
const PIECE = [1 / 62, 1 / 29, 1 / 35, 1 / 3] as const, FETCH = [100, 118, 135, 150] as const;
/** Of an hour of play so much goes into getting somewhere with a lesson, and so much into something one has not done before. The rest is talk, bench and bag. */
const SHARE = { lesson: 0.6, first: 0.22 } as const;
/** After so many hours of play he has fought long enough with one weapon (mastery.ts), whatever else he was after. */
const MASTERED_AT = 20;

/** One more of it, when he has had so many different ones already. Only of beasts are there so many kinds that it gets harder to find another one. */
const hoursOne = (what: Did, had: number): number => (what === 'beast' ? KIND_HOURS[Math.min(KIND_HOURS.length - 1, Math.floor(had / 10))]! : TAKES[what]);
const hoursOf = (a: Ask, had: number): number => { let h = 0; for (let k = had; k < a.n; k++) h += a.what === 'beast' && !a.kinds ? TAKES.beast : hoursOne(a.what, k); return h; };
export interface Reckoned { /** Ability, and after how many hours. */ readonly lessons: readonly (readonly [abil: string, at: number])[]; /** After how many hours each point comes. */ readonly points: readonly number[] }
export function reckon(c: ClassId, company: boolean, hours = 200): Reckoned {
  const can = (w: Did, power: number): boolean => power >= WEARS[w] && (company || !TOGETHER.has(w));
  const all = lessonsFor(c), learned: [string, number][] = [], points: number[] = [];
  /** What each teacher has been shown since he asked for it, and what he has been brought. */
  const shown = new Map<string, DidLog>(), brought = new Map<string, number>();
  let did: DidLog = {}, t = 0, spent = { lesson: 0, first: 0 }, no = 0;
  const has = (abil: string): boolean => learned.some(([a]) => a === abil);
  const open = (l: Lesson): boolean => !has(l.abil) && (l.teacher?.after === undefined || has(l.teacher.after));
  /** Different ones are counted over a whole life, whoever asks and whenever he does. */
  const logOf = (a: Ask, log: DidLog): DidLog => (a.kinds ? did : log);
  const wantsOf = (way: Way, log: DidLog): Ask[] => way.filter((a) => !isMet(logOf(a, log), a));
  const cost = (way: Way, log: DidLog): number => way.reduce((n, a) => n + hoursOf(a, haveOf(logOf(a, log), a)), 0);
  const left = (b: Bring | undefined, abil: string): number => (b ? b.n - (brought.get(abil) ?? 0) : 0);
  /** He does one of it: it counts for whoever has asked for it, and for himself. */
  const doOne = (what: Did): number => { const which = `x${no++}`; const long = hoursOne(what, kindsDid(did, what)); did = add(did, what, which); for (const l of all) if (l.teacher && open(l)) shown.set(l.abil, add(shown.get(l.abil) ?? {}, what, which)); return long; };
  const next = (kind: 'lesson' | 'first', power: number): number | null => {
    if (kind === 'first') {
      if (points.length >= MOST_POINTS) return null;
      const f = FIRSTS.filter((x) => !isDone(x, did) && x.ask.what !== 'mastered' && can(x.ask.what, power)).sort((a, b) => cost([a.ask], did) - cost([b.ask], did))[0];
      return f ? doOne(f.ask.what) : null;
    }
    let best: { hours: number; go: () => number } | null = null;
    for (const l of all.filter(open)) {
      if (l.teacher) {
        const { wants, brings } = l.teacher, log = shown.get(l.abil) ?? {}, still = wantsOf(wants, log), n = left(brings, l.abil), ask = still.find((a) => can(a.what, power)), fetch = n > 0 && brings !== undefined && power >= FETCH[brings.step];
        const h = cost(wants, log) + (brings ? n * PIECE[brings.step] : 0);
        if ((ask || fetch) && (!best || h < best.hours)) best = { hours: h, go: () => { if (ask) return doOne(ask.what); brought.set(l.abil, brings!.n - n + 1); return PIECE[brings!.step]; } };
      }
      for (const way of l.found?.ways ?? []) {
        const still = wantsOf(way, did), ask = still.find((a) => can(a.what, power));
        if (ask && still.every((a) => company || !TOGETHER.has(a.what)) && (!best || cost(way, did) < best.hours)) best = { hours: cost(way, did), go: () => doOne(ask.what) };
      }
    }
    return best ? best.go() : null;
  };
  const isLearned = (l: Lesson): boolean => (l.teacher ? wantsOf(l.teacher.wants, shown.get(l.abil) ?? {}).length === 0 && left(l.teacher.brings, l.abil) <= 0 : l.found!.ways.some((w) => wantsOf(w, did).length === 0));
  while (t < hours && (learned.length < all.length || points.length < MOST_POINTS)) {
    const kinds = (['lesson', 'first'] as const).filter((k) => (k === 'lesson' ? learned.length < all.length : points.length < MOST_POINTS)).sort((a, b) => spent[a] / SHARE[a] - spent[b] / SHARE[b]);
    let cost_ = 0, went: 'lesson' | 'first' = kinds[0]!;
    for (const k of kinds) { const h = next(k, powerAfter(t)); if (h === null) continue; cost_ = h; went = k; break; }
    // Nothing he could do in what he wears: he goes and sees to that first.
    if (cost_ === 0) { t += 0.1; continue; }
    // Whoever has nothing of the one kind to do does not wait for it: what he has not used of its share is gone.
    for (const k of kinds) if (k !== went && kinds.indexOf(k) < kinds.indexOf(went)) spent = { ...spent, [k]: (spent[went] / SHARE[went]) * SHARE[k] };
    spent = { ...spent, [went]: spent[went] + cost_ };
    t += cost_ / (SHARE.lesson + SHARE.first);
    if (t >= MASTERED_AT && !did.mastered) did = add(did, 'mastered', 'x');
    for (const l of all) if (open(l) && isLearned(l)) learned.push([l.abil, t]);
    while (points.length < pointsOf(did)) points.push(t);
  }
  return { lessons: learned, points };
}
