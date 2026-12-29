import type { Kind } from '../alert.ts';
import type { NodeWar } from '../state.ts';
import { moreFor } from '../tuning.ts';
import type { NodeDef } from '../types.ts';
import { placeOf, type PlaceKind } from './types.ts';

/**
 * The way through a town of theirs, from the gate to whoever commands there. Three stages, one behind the other, and each is won in a way of
 * its own: a street with a barricade across it, a yard with a beacon to which they rally, and the last ring before the command. Whoever
 * holds out in one goes back to the next when it breaks. A kind of place says what its stages are; nothing here knows a place by its name.
 */
export type Stage = 0 | 1 | 2;
export type ThingKey = 'pitch' | 'beacon' | 'bell' | 'store';
/** Something that decides the fight there, for whoever gets to it (F). */
export interface StreetThing {
  readonly key: ThingKey; readonly stage: Stage; readonly name: string; readonly prompt: string;
  /** What it does as long as nobody has seen to it. `calls`: so many more of a full stage in so long, while it is fought over. `holds`: as long as it is so, the stage does not break. */
  readonly calls?: { readonly share: number; readonly everyMs: number }; readonly holds?: true;
  /** What happens when somebody has: so much of the stage runs to save it, and is not seen again. */ readonly thins?: number;
  /** What everybody near it is told. */ readonly said: string;
}
export interface StreetStage {
  /** In a sentence, behind "the". */ readonly name: string; /** What there is to do, in a few words. */ readonly line: string; /** When it is ours. */ readonly said: string;
  /** Who stands there: for one or two people, in pairs that one can take one after the other; and for more. */ readonly few: readonly Kind[]; readonly many: readonly Kind[];
}
export interface StreetsDef { readonly stages: readonly [StreetStage, StreetStage, StreetStage]; readonly things: readonly StreetThing[] }

const MIN = 60_000;
export const STREET = {
  /** Men of a stage for one or two people, by ring of the place, and so many more in each; one more at the highest alert; and so much of it again for everybody beyond the second. */
  men: [0, 4, 5, 6, 7], more: [0, 1, 1], perPerson: 0.46, crowd: 0.2, most: 44,
  /** With so little of it left a stage breaks, and whoever still stands runs back to the next: there so long after. */ breaks: 0.26, runMs: 11_000,
  /** Whoever has taken a stage has to hold it once: so long after they come for it, so much of the next one's men, and whoever is alone meets no more than two. They have had enough after so long. */ push: 0.5, pushMs: 20_000, /** To one or two: when they have had time to sit down. */ pushMsFew: 32_000, breathMs: 15_000, pushFor: 4 * MIN,
  /** Against four and more they come a second time, so long after the first of them are beaten; and out of the keep, when those who have the say are out. */ again: 4, againMs: 12_000,
  /** The same for a camp before the walls of such a place, if it was so large: the last ones run for the gate. */ campBreaks: 0.26, campLeast: 7, /** No more than so many times its men in a stage by those who have run there; against one or two no more than it has room for. */ crammed: 1.25,
  /** What is ours stays ours as long as somebody is about, and so long after. */ holds: 20 * MIN,
  /** To one alone, and to two, they are called less often: so much longer in between. */ callsFew: [2.4, 1.5],
  /** A fight counts as going on for so long after the last of them has fallen. */ fresh: 45_000,
  /** With so few of them left, and nobody of theirs fallen for so long although we are there, the rest go back by themselves. */ weary: 0.5, wearyMs: 3 * MIN,
  /** Who still stands in a camp outside comes in at our back: so many in so long. */ sends: 2, sendsMs: 40_000,
  /** Who has the say there. All of them have to fall. */ say: ['captain', 'guard.0', 'guard.1'],
  /** Once it has fallen: so far down the road our wagons have been waiting, metres. */ wagonsM: 210,
} as const;

const THINGS = {
  pitch: { key: 'pitch', stage: 0, name: 'Pitch Cauldron', prompt: 'Tip it over', said: 'The pitch runs down their own street, and it burns.' },
  beacon: { key: 'beacon', stage: 1, name: 'War Beacon', prompt: 'Put it out', calls: { share: 0.12, everyMs: 26_000 }, holds: true, said: 'The beacon is out. Nobody comes to it any more.' },
  store: { key: 'store', stage: 2, name: 'Winter Store', prompt: 'Set fire to it', thins: 0.34, said: 'Their winter is burning. Some of them run to save it.' },
  bell: { key: 'bell', stage: 2, name: 'Alarm Bell', prompt: 'Cut the rope', calls: { share: 0.12, everyMs: 30_000 }, said: 'The bell is down. Nobody else will come.' },
} as const satisfies Record<ThingKey, StreetThing>;
/** A heavy one and somebody who shoots are never a pair for one alone (as in alert.ts). */
const FEW: readonly [readonly Kind[], readonly Kind[], readonly Kind[]] = [
  ['shot', 'foot', 'foot', 'foot', 'shot', 'foot', 'foot', 'hound', 'foot', 'foot'], ['foot', 'fire', 'foot', 'foot', 'shot', 'foot', 'heavy', 'foot', 'foot', 'hound'], ['foot', 'foot', 'heavy', 'foot', 'foot', 'fire', 'foot', 'shot', 'foot', 'foot'],
], MANY: readonly [readonly Kind[], readonly Kind[], readonly Kind[]] = [
  ['shot', 'foot', 'foot', 'heavy', 'shot', 'foot', 'foot', 'shot', 'foot', 'hound'], ['lead', 'foot', 'fire', 'foot', 'hound', 'foot', 'foot', 'shot', 'heavy', 'foot'], ['heavy', 'foot', 'foot', 'fire', 'shot', 'foot', 'heavy', 'foot', 'shot', 'lead'],
];
const stage = (k: Stage, name: string, line: string, said: string): StreetStage => ({ name, line, said, few: FEW[k], many: MANY[k] });
export const STREETS: Readonly<Partial<Record<PlaceKind, StreetsDef>>> = {
  town: {
    stages: [
      stage(0, 'barricaded street', 'Break the barricade. Mind the slingers above it, and the pitch', 'The street is ours. They run back to their yard.'),
      stage(1, 'beacon yard', 'They rally to a beacon. Put it out, or they never end', 'The yard is ours. What is left of them runs for the last ring.'),
      stage(2, 'last ring', 'The last ring. Its bell calls more of them until it is down', 'The last ring is broken. Those who have the say come out.'),
    ],
    things: [THINGS.pitch, THINGS.beacon, THINGS.store, THINGS.bell],
  },
  warcamp: {
    stages: [
      stage(0, 'line of wagons', 'Break the line of wagons. Mind the slingers above it, and the pitch', 'The line is ours. They run back to the drill ground.'),
      stage(1, 'drill ground', 'They rally to a beacon. Put it out, or they never end', 'The drill ground is ours. What is left of them runs for the stakes.'),
      stage(2, 'stakes', 'The stakes before the big tent. A bell calls more of them until it is down', 'The stakes are down. Those who have the say come out.'),
    ],
    things: [THINGS.pitch, THINGS.beacon, THINGS.store, THINGS.bell],
  },
};
export const streetsOf = (n: Pick<NodeDef, 'place' | 'ring'>): StreetsDef | null => STREETS[placeOf(n)] ?? null;

// ── How it stands ───────────────────────────────────────────────────────────────

export interface StageState { men: number; full: number; /** Last time one of them fell. */ hitAt: number; /** On their way to it, and when they are there. */ due: number; dueAt: number }
export interface Siege {
  /** Stages that are ours, from the gate on. */ won: 0 | 1 | 2 | 3; stages: StageState[];
  /** Last time somebody of ours was there. */ aboutAt: number; /** What has been seen to, by its key. */ done: ThingKey[]; /** Who of those who have the say has fallen. */ down: string[];
  /** When the next ones are called, and when the next ones come in from outside. */ callAt: number; sendAt: number;
  /** They come for the stage we have just taken: when, how many are still on their feet, and until when, once they are out. */ push?: { stage: Stage; men: number; at: number; until: number | null; /** So many more times after this one. */ more: number };
}
export const stageMen = (ring: number, k: Stage, tier: number, people: number): number => Math.min(STREET.most, Math.round((STREET.men[ring]! + STREET.more[k] + (tier >= 3 ? 1 : 0)) * moreFor(people, STREET)));
export function newSiege(ring: number, tier: number, people: number, now: number): Siege {
  return { won: 0, stages: ([0, 1, 2] as const).map((k) => { const men = stageMen(ring, k, tier, people); return { men, full: men, hitAt: 0, due: 0, dueAt: 0 }; }), aboutAt: now, done: [], down: [], callAt: 0, sendAt: 0 };
}
export const copySiege = (q: Siege): Siege => ({ ...q, stages: q.stages.map((c) => ({ ...c })), done: [...q.done], down: [...q.down], ...(q.push ? { push: { ...q.push } } : {}) });
/** Somebody has begun with it. */
export const isBegun = (q: Siege): boolean => q.won > 0 || q.done.length > 0 || q.stages.some((c) => c.men < c.full);
/** What still keeps a stage from breaking; null: nothing but its men. */
export const heldBy = (def: StreetsDef, q: Pick<Siege, 'done'>, k: Stage): StreetThing | null => def.things.find((t) => t.stage === k && t.holds && !q.done.includes(t.key)) ?? null;
/** What calls more of them there. */
export const calledBy = (def: StreetsDef, q: Pick<Siege, 'done'>, k: Stage): StreetThing | null => def.things.find((t) => t.stage === k && t.calls && !q.done.includes(t.key)) ?? null;
/** On the wire, and for whoever lays the place out. */
export interface WireStreet { won: 0 | 1 | 2 | 3; men: readonly number[]; full: readonly number[]; done: readonly ThingKey[]; down: readonly string[]; /** They come for the stage behind us: how many are left of them, and whether they are out already. */ push?: { men: number; out: boolean } }
export const wireStreet = (n: Pick<NodeWar, 'siege'>): WireStreet | null => (n.siege ? { won: n.siege.won, men: n.siege.stages.map((c) => Math.ceil(c.men)), full: n.siege.stages.map((c) => c.full), done: n.siege.done, down: n.siege.down, ...(n.siege.push ? { push: { men: Math.ceil(n.siege.push.men), out: n.siege.push.until !== null } } : {}) } : null);
