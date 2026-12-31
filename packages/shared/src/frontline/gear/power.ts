import { deepOn } from '../deep/switch.ts';
import { PLACE_SIZE, powerOf, strengthFor, type PlaceSize } from '../size.ts';

/**
 * Power, the one number there is over here instead of levels. Mine is what I wear (strength.ts), theirs stands in the lists below, and what lies
 * between the two decides a fight before it has begun. DESIGN-3, section 2. Inside the engine it is still a strength: 100 is 12, 170 is 19.
 */
export { powerOf, strengthFor } from '../size.ts';

// ── Who has how much ────────────────────────────────────────────────────────────

/** Theirs, by what they hold: near the way in, and at the far end of the land. A land may have its own list (`LandDef.power`), and a single place its own number (`NodeDef.power`). */
export type PowerList = Readonly<Partial<Record<PlaceSize, readonly [near: number, far: number]>>>;
export const POWER_AT: Readonly<Record<PlaceSize, readonly [near: number, far: number]>> = {
  /** Scouts and whoever is out on the roads as well. */
  picket: [115, 125], /** The line they have dug in along: whoever is on it is as good as those who hold the next place behind it. */ line: [125, 155], post: [130, 130], works: [135, 145], village: [135, 145], warcamp: [150, 160], town: [150, 165],
};
/** Whoever commands has so much more than his men. */
export const LORD_MORE: Readonly<Record<PlaceSize, number>> = { picket: 5, line: 5, post: 10, works: 10, village: 10, warcamp: 20, town: 20 };
/** The whole land awake: those who come then are the better ones. */
export const AWAKE_MORE = 5;
export const MOST_POWER = 180;

/** `deep`: 0 at the way in, 1 at the main place of the land. */
export function powerAt(kind: PlaceSize, deep: number, o: { list?: PowerList; own?: number; awake?: boolean; lord?: boolean } = {}): number {
  const [near, far] = o.list?.[kind] ?? POWER_AT[kind], d = Math.max(0, Math.min(1, deep));
  return Math.min(MOST_POWER, Math.round(o.own ?? near + (far - near) * d) + (o.awake ? AWAKE_MORE : 0) + (o.lord ? LORD_MORE[kind] : 0));
}
/** Of whatever lives in a country and belongs to nobody: its own numbers, or its levels from before. */
export const powerOfCountry = (c: { readonly power?: readonly [number, number]; readonly levels?: readonly [number, number] }): readonly [least: number, most: number] => c.power ?? (c.levels ? [powerOf(c.levels[0]), powerOf(c.levels[1])] : [100, 120]);
/** A ring of a land (1 near the way in, 4 its main place) as a depth. */
export const deepOf = (ring: number): number => Math.max(0, Math.min(1, (ring - 1) / 3));
export const isPlaceSize = (k: string): k is PlaceSize => Object.hasOwn(PLACE_SIZE, k);

// ── What lies between two ───────────────────────────────────────────────────────

/**
 * For every 10 of power between them the weaker one does so much less, and takes so much more; and no more than so much. With 8 % somebody in
 * crude gear still won every third fight against a soldier of a post, whom he has to lose against; with 11 % one in nine (tests/bots/frontPower.ts).
 */
export interface Gap { readonly per10: number; readonly most: number }
export const GAP: Gap = { per10: 0.11, most: 0.45 };
/**
 * With "behind the lines" on (deep/switch.ts) skill may beat power: what the gear itself holds does nearly all of it, and this only says that a gap is a gap.
 * Measured with tests/bots/frontDeep.ts: somebody very good in crude gear beats one soldier of the far end of the land in a long fight, and never two.
 */
export const GAP_DEEP: Gap = { per10: 0.04, most: 0.3 };
export const gapNow = (): Gap => (deepOn() ? GAP_DEEP : GAP);
/** What a blow is worth of what it would be between equals. By strength, as the engine has it. */
export const gapMult = (striker: number, struck: number): number => { const g = gapNow(); return 1 + Math.max(-g.most, Math.min(g.most, ((powerOf(striker) - powerOf(struck)) / 10) * g.per10)); };

// ── How somebody stands to me ───────────────────────────────────────────────────

/** Seven steps, each with a colour and with a sign for whoever does not see the colour. */
export type Stands = 'grey' | 'green' | 'white' | 'yellow' | 'orange' | 'red' | 'skull';
export interface StandsHow { readonly from: number; readonly id: Stands; /** Arrows: so many up, or down. */ readonly arrows: number; readonly word: string }
export const STANDS: readonly StandsHow[] = [
  { from: -Infinity, id: 'grey', arrows: -2, word: 'Trivial' }, { from: -35, id: 'green', arrows: -1, word: 'Easy' }, { from: -12, id: 'white', arrows: 0, word: 'Even match' },
  { from: 8, id: 'yellow', arrows: 1, word: 'Hard' }, { from: 16, id: 'orange', arrows: 2, word: 'Very hard' }, { from: 26, id: 'red', arrows: 3, word: 'Extremely hard' },
  { from: 40, id: 'skull', arrows: 0, word: 'Impossible' },
];
/** Behind the lines nothing is impossible for whoever is good enough. */
const DEADLY: StandsHow = { from: 40, id: 'skull', arrows: 0, word: 'Deadly' };
/** Both as power. */
export function standsTo(theirs: number, mine: number): StandsHow { const d = theirs - mine; let s = STANDS[0]!; for (const q of STANDS) if (d >= q.from) s = q; return s.id === 'skull' && deepOn() ? DEADLY : s; }
/** "You hit 24% weaker, and are hit 24% harder". Empty between equals. */
export function gapWords(theirs: number, mine: number): string {
  const k = Math.round((gapMult(strengthFor(mine), strengthFor(theirs)) - 1) * 100);
  return k === 0 ? '' : k < 0 ? `You deal ${-k}% less damage to it, and it deals ${-k}% more damage to you` : `You deal ${k}% more damage to it, and it deals ${k}% less damage to you`;
}
