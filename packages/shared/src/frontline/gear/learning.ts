import type { ClassId } from '../../data/types.ts';
import { haveOf, isMet, type Ask, type DidLog } from './did.ts';

/**
 * What one can do, and how one comes by it. Everybody begins with four abilities: one that opens, one that costs, one that brings him there or
 * away, one that gets him out of it. Every other one is LEARNED, by itself and once: from somebody who wants something done for it, or out of
 * something one comes across where it is not easy to get to. There are no levels in this. How long it takes is reckoned in reckon.ts.
 * What the teachers say stands in tales/shore/lessons.ts. A leaf, like did.ts.
 */
/** Everything is done as well as it can be from the first day on; practice makes nobody hit harder. */
export const SKILL_RANK = 4;
export const START: Readonly<Record<ClassId, readonly [string, string, string, string]>> = {
  warrior: ['savage_strike', 'cleave', 'rush', 'shield_bash'],
  mage: ['firebolt', 'arcane_blast', 'blink', 'lull'],
  ranger: ['quick_shot', 'aimed_shot', 'disengage', 'pinning_shot'],
};

/** Stuff a teacher wants brought: a family of the land he is in and its step, 0 to 3. */
export interface Bring { readonly family: 'metal' | 'timber' | 'fibre' | 'hide'; readonly step: 0 | 1 | 2 | 3; readonly n: number }
export interface Teacher { /** His id. He is at the portal, so nobody has to win a land to find him. */ readonly who: string; readonly wants: readonly Ask[]; readonly brings?: Bring; /** Not before he has been taught this. */ readonly after?: string }
/** One way to a page: all of these. */
export type Way = readonly Ask[];
export interface Found {
  /** Any of these will do, and one of them can always be gone alone. */ readonly ways: readonly [Way, ...Way[]];
  /** What it is, when one has it in one's hands. */ readonly text: string;
}
export interface Lesson { readonly abil: string; readonly classId: ClassId; readonly teacher?: Teacher; readonly found?: Found }

const taught = (classId: ClassId, abil: string, who: string, wants: readonly Ask[], more: Pick<Teacher, 'brings' | 'after'> = {}): Lesson => ({ abil, classId, teacher: { who, wants, ...more } });
const found = (classId: ClassId, abil: string, text: string, ...ways: [Way, ...Way[]]): Lesson => ({ abil, classId, found: { ways, text } });
const of = (what: Ask['what'], n = 1): Ask => ({ what, n });
/** So many different ones. */
const sorts = (what: Ask['what'], n: number): Ask => ({ what, n, kinds: true });

/**
 * What a teacher may ask for: nothing that can be mown. Somebody in crude things kills two hundred beasts an hour (tests/bots/frontHunt.ts), and
 * twenty of us together a thousand of theirs; whoever asks for a number of dead asks for ten minutes. So it is different kinds, minutes in a
 * fight, whoever fell by one's own hand, and what there is only one of at a time.
 *
 * In the order in which they usually come (reckon.ts; a test holds it): bots that have got so far have been taught as many from the top. A pair of the weapon (kits.ts) is learned once, for either weapon: Shield Slam is Fell with a great axe in one's hands.
 */
export const LESSON_LIST: readonly Lesson[] = [
  taught('warrior', 'put_down', 'shore:hamo', [sorts('beast', 22)]),
  taught('warrior', 'hobble', 'shore:nob', [of('hound', 25)]),
  taught('warrior', 'shield_slam', 'shore:hamo', [of('fought', 45)], { after: 'put_down' }),
  taught('warrior', 'split_plate', 'front:smith', [of('mailed', 15)], { brings: { family: 'metal', step: 1, n: 20 } }),
  taught('warrior', 'grit', 'shore:toby', [of('old', 3)]),
  found('warrior', 'defensive_stance', 'A drill book, in a hand nobody here can read. But somebody has drawn little men in the margin, and the last one is still standing.', [of('hall', 2)], [of('cave', 5)]),
  taught('warrior', 'rouse', 'front:captain', [of('horn'), of('fought', 60)], { after: 'shield_slam' }),
  taught('warrior', 'taunt', 'shore:pim', [sorts('beast', 33)]),
  found('warrior', 'reaping_wheel', 'Cut into the haft of an axe, all the way round: one man, a great many others, and a line that goes through all of them. It only makes sense if one turns it.', [of('captain')], [of('old', 8)]),

  taught('mage', 'ember_brand', 'shore:rufus', [sorts('beast', 21)], { brings: { family: 'fibre', step: 0, n: 12 } }),
  taught('mage', 'frost_nova', 'front:widower', [of('night_out', 3)], { after: 'ember_brand' }),
  found('mage', 'glass_ward', 'A pane of glass, wrapped in a page. The page says to stand behind it, and not to lean on it.', [of('cache'), of('cave', 3)], [of('hall', 3)]),
  taught('mage', 'hush', 'shore:edwin', [of('singer', 25)]),
  taught('mage', 'rime_lance', 'shore:dorcas', [of('fought', 55)], { brings: { family: 'fibre', step: 1, n: 20 } }),
  found('mage', 'hoarfrost', 'Scratched into stone at the very back, where it has never been warm. One has to put one\'s hand on it to read it, and then one has understood.', [of('cave', 8)], [of('great', 2)], [of('hall', 8)]),
  taught('mage', 'clear_mind', 'front:healer', [of('old', 4)], { brings: { family: 'fibre', step: 1, n: 24 }, after: 'rime_lance' }),
  found('mage', 'meteor', 'A leaf out of one of their song books. The notes go down, and down, and at the end there is a hole burnt into the page.', [of('captain')], [of('hall', 7)], [of('old', 10)]),

  taught('ranger', 'volley', 'front:scout', [sorts('beast', 21)], { brings: { family: 'timber', step: 0, n: 30 } }),
  taught('ranger', 'poison_arrow', 'shore:agnes', [sorts('beast', 25)], { brings: { family: 'fibre', step: 0, n: 12 } }),
  taught('ranger', 'rattling_shot', 'shore:edwin', [of('singer', 20)]),
  found('ranger', 'jaw_trap', 'It lay open in a run that all of them use, with half a boot in it. Somebody has scratched into the iron how one sets it. He has not got to the end.', [of('hound', 40)], [of('den', 3)], [of('cave', 6)]),
  taught('ranger', 'field_dressing', 'shore:toby', [of('old', 4)]),
  found('ranger', 'mark_prey', 'A hide with chalk on it. Somebody has marked every place where it went in, and every place where it did not, and drawn a ring round the one that counted.', [of('captain')], [of('picket', 5)], [of('old', 9)]),
  found('ranger', 'smoke_pot', 'A pot, a lid, and a list of what goes in. At the bottom, in another hand: and then be somewhere else.', [of('hall', 5)], [of('wide_gate', 2)], [of('cave', 10)]),
];
export const lessonsFor = (c: ClassId): readonly Lesson[] => LESSON_LIST.filter((l) => l.classId === c);
export const lessonOf = (abil: string): Lesson | undefined => LESSON_LIST.find((l) => l.abil === abil);
/** Everything of a class that comes from no talent, as it is with the plain weapon in one's hands. */
export const allOf = (c: ClassId): readonly string[] => [...START[c], ...lessonsFor(c).map((l) => l.abil)];
/** The quest in which a teacher asks for it. */
export const taleOfLesson = (abil: string): `tale:${string}` => `tale:shore:learn_${abil}`;

/** Which of the ways to it he has got furthest on, how far that is, and whether that is all the way. */
export function wayTo(f: Found, d: DidLog | undefined): { way: Way; have: number; need: number; there: boolean } {
  let best = { way: f.ways[0] as Way, have: 0, need: 1, there: false }, most = -1;
  for (const way of f.ways) {
    const need = way.reduce((n, a) => n + a.n, 0), have = way.reduce((n, a) => n + haveOf(d, a), 0), there = way.every((a) => isMet(d, a));
    if (there || have / need > most) { most = have / need; best = { way, have, need, there }; }
    if (there) break;
  }
  return best;
}
/** What he comes upon now: whatever he has got all the way to, and has not learned. */
export const foundNow = (c: ClassId, learned: readonly string[], d: DidLog): readonly Lesson[] => lessonsFor(c).filter((l) => l.found !== undefined && !learned.includes(l.abil) && wayTo(l.found, d).there);

/** One of a way, in words. */
const WORDS: Readonly<Partial<Record<Ask['what'], readonly [one: string, many: string]>>> = {
  captain: ['On whoever commands one of their places', 'On those who command their places'], hall: ['In a hall', 'In the halls'], cave: ['In a cave', 'In the caves'], old: ['On an old beast', 'On the old beasts'], great: ['On a great one', 'On the great ones'],
  cache: ['In an ancient cache', 'In ancient caches'], den: ['In a den', 'In dens'], picket: ['At one of their pickets', 'At their pickets'], wide_gate: ['Behind a gate of theirs that stands wide open', 'Behind gates of theirs that stand wide open'], hound: ['Where their dogs run', 'Where their dogs run'],
};
export const askWords = (a: Ask): string => { const w = WORDS[a.what] ?? [a.what, a.what]; return a.n > 1 ? `${w[1]} (${a.n})` : w[0]; };
/** Where it is to be had: "In the halls (3), or in the caves (7)". */
export const whereFound = (f: Found): string => f.ways.map((w) => w.map(askWords).join(' and ')).map((s, i) => (i ? s[0]!.toLowerCase() + s.slice(1) : s)).join(', or ');
