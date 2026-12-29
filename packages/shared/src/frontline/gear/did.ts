/**
 * What somebody has done over here, counted. There is no level, no rank and no experience in the second world (docs/FRONTLINE.md): what one can
 * do comes of single things one has done, and this is the only count of them. Firsts (firsts.ts) and lessons (learning.ts) read it, and so
 * do the few rules that want to know whether somebody has ever made anything. A leaf: imports nothing.
 *
 * Whoever builds something worth telling at home calls `did(zone, p, what, which)` on the server (world/frontline/gear/did.ts), once for
 * everybody who had a part in it, and that is all there is to do.
 */
export type Did =
  // Out in the country.
  | 'beast' /** A beast one tells of: one of a kind in its country. */ | 'old' /** A great one, that it takes five and more for. */ | 'great'
  /** Another country walked into. */ | 'country'
  /** A cave or a small dungeon, to its end. */ | 'cave' /** A big one: a hall. */ | 'hall'
  | 'cache' /** A camp of one's own, a fire and a bedroll. */ | 'own_camp' /** From dusk till dawn outside of every camp of ours. */ | 'night_out'
  // Against them.
  | 'vhar' /** A minute in a fight with them. */ | 'fought' /** By one's own hand: one who bites and barks, one of their singers, one in mail. */ | 'hound' | 'singer' | 'mailed'
  | 'picket' | 'camp' /** Whoever commands a place. */ | 'captain' /** Whoever commands a land. */ | 'warlord' | 'ward'
  | 'banner' /** Held against those who came to have it back. */ | 'defended' | 'raid' /** A gate of theirs behind our lines, shut. */ | 'gate' /** One that had been left alone until it stood wide open. */ | 'wide_gate' | 'den' | 'ruin'
  // With one's hands, and for the others.
  | 'made' /** The best one's hands can make of a stuff (crafts/make.ts). */ | 'masterpiece' | 'marked' | 'load' | 'build' | 'gave' | 'spare' | 'wagon' | 'helped' | 'horn'
  /** A weapon that has nothing more to hide from him. */ | 'mastered';

/** How often he has done it, and beside it, as `old:front:old_red_crown`, which ones: as many of those as there are different ones. */
export type DidLog = Readonly<Record<string, number>>;
export const NOTHING_DONE: DidLog = {};
export const timesDid = (d: DidLog | undefined, what: Did): number => d?.[what] ?? 0;
/** How many different ones. */
export function kindsDid(d: DidLog | undefined, what: Did): number { let n = 0; const pre = `${what}:`; for (const k in d) if (k.startsWith(pre)) n++; return n; }
export const everDid = (d: DidLog | undefined, what: Did, which: string): boolean => (d?.[`${what}:${which}`] ?? 0) > 0;
/** Once more. `which`: only of what there are few of, or the list never ends. */
export function add(d: DidLog, what: Did, which?: string, n = 1): DidLog {
  const key = which === undefined ? null : `${what}:${which}`;
  return { ...d, [what]: (d[what] ?? 0) + n, ...(key !== null && !d[key] ? { [key]: 1 } : {}) };
}
/** So much of it asked for: so often, or so many different ones. */
export interface Ask { readonly what: Did; readonly n: number; readonly kinds?: true }
export const haveOf = (d: DidLog | undefined, a: Ask): number => Math.min(a.n, a.kinds ? kindsDid(d, a.what) : timesDid(d, a.what));
export const isMet = (d: DidLog | undefined, a: Ask): boolean => haveOf(d, a) >= a.n;

/**
 * How long one of these takes somebody who goes out for nothing else, in hours: the way there, the fight, the breath after it, and a share of
 * the times it goes wrong. MEASURED is only `beast`: whoever takes what is nearest kills two hundred and more an hour in crude things
 * (tests/bots/frontHunt.ts), which is why nobody asks for a number of them, and how long it takes to find different ones (KIND_HOURS). All others
 * are guesses: a third of an hour in a fight for every hour one goes out for one, an old beast that is somewhere else every fifty minutes, an
 * hour and more to get a party into a hall and through it, places that take days to fall. Both reckonings (firsts.ts, learning.ts) stand on
 * this one table: whoever has seen somebody play changes it here.
 */
export const TAKES: Readonly<Record<Did, number>> = {
  beast: 1 / 200, old: 1, great: 3, country: 0.2, cave: 0.75, hall: 1.5, cache: 0.6, own_camp: 0.3, night_out: 0.8,
  vhar: 1 / 100, fought: 1 / 18, hound: 1 / 12, singer: 1 / 12, mailed: 1 / 10, picket: 2, camp: 3, captain: 8, warlord: 40, ward: 8, banner: 9, defended: 3, raid: 1.5, gate: 1, wide_gate: 5, den: 2, ruin: 4,
  made: 0.3, masterpiece: 2.5, marked: 10, load: 1 / 250, build: 1 / 250, gave: 0.25, spare: 0.5, wagon: 0.75, helped: 0.3, horn: 0.5, mastered: 20,
};
/**
 * How long it takes whoever is after it to find one more kind of beast, for the first ten, the next ten and so on. The first 25 are measured, with
 * tests/bots/frontHunt.ts (KINDS=1; four runs, all three classes): 10 after half an hour, 20 after 1.0 to 1.4, 25 after 3.4. A country has 21 to 29 kinds,
 * about half of them its own. What comes after is a guess for somebody who walks over into the next country: the bot does not, and had its thirtieth after 11 to 13 hours.
 */
export const KIND_HOURS: readonly number[] = [0.05, 0.07, 0.42, 0.55, 0.6, 0.65];
/** What nobody does alone, whatever he wears. */
export const TOGETHER: ReadonlySet<Did> = new Set<Did>(['great', 'picket', 'camp', 'captain', 'warlord', 'ward', 'banner', 'defended', 'gate', 'wide_gate']);
