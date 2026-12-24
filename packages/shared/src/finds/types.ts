import type { BiomeId, RegionId } from '../continent/api.ts';
import type { EnemyId } from '../data/enemies.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Rarity, RewardSlot } from '../items/index.ts';
import type { Want } from '../realm/draft.ts';
import type { PersonId } from '../vale/people.ts';

/**
 * Finds: what lies between the places. Each has a point: one gets, learns, decides or risks something there.
 * A kind says how it behaves and where it belongs, a country says what it is called and what is written on it,
 * and `spots.ts` says where it is.
 */
export type FindKindId =
  // Something to take
  | 'wagon' | 'wreck' | 'courier' | 'hollow' | 'cellar' | 'cache' | 'perch' | 'raft' | 'bones'
  // Something to read
  | 'page' | 'stone' | 'grave' | 'chart' | 'notice'
  // Something that does one good
  | 'shrine' | 'spring' | 'ribbons' | 'view'
  // Somebody
  | 'hermit' | 'tinker' | 'deserter' | 'dicer' | 'drover' | 'runaway' | 'rope'
  // Something to decide or to risk
  | 'idol' | 'well' | 'riddle' | 'bell' | 'snare' | 'quarrel' | 'mired' | 'hunt'
  // What there is to do in the middle of a place, and nowhere else
  | 'heart'
  // Something that bites
  | 'beast' | 'den' | 'bait' | 'mound' | 'eyrie' | 'captive'
  // Something that grows again
  | 'herb' | 'ore' | 'fishing' | 'bees' | 'fruit';
export type FindId = `find:${string}`;

/** What gives it away from 60 metres and more. Drawn by the client (render/env/continent/finds/signs.ts). */
export type Sign = 'smoke' | 'thin_smoke' | 'dark_smoke' | 'light' | 'glint' | 'birds' | 'pennant' | 'tracks' | 'motes' | 'steam' | 'bees' | 'none';

/** What comes of it. The numbers follow from the level of the find (rules.ts). */
export type FindEffect =
  /** A share of what an ordinary quest pays there. */
  | { t: 'coins'; share: number }
  | { t: 'goods'; good: string; n?: number }
  | { t: 'gear'; rarity: Rarity; slot?: RewardSlot }
  | { t: 'aura'; aura: string }
  | { t: 'heal' }
  /** A share of full health. It never kills. */
  | { t: 'hurt'; share: number }
  /** They come at once. What is behind `then` is for whoever beats them. */
  | { t: 'foes'; who: readonly FoePick[]; then?: readonly FindEffect[]; after?: string }
  /** The nearest finds one does not know yet, marked on the map. */
  | { t: 'reveal'; n: number; within: number }
  /** To the nearest hub, or to one further on. */
  | { t: 'lift' }
  /** To the other end of the line this one hangs on. */
  | { t: 'across' }
  /** One of these, by weight. `says` is what one reads then. */
  | { t: 'luck'; of: readonly { w: number; says: string; gives: readonly FindEffect[] }[] }
  /** Dice: the stake is gone, or comes back twice. */
  | { t: 'dice'; stake: number };
/** Who comes: somebody of this country of that sort, or one certain enemy. */
export type FoePick = EnemyId | '@man' | '@beast' | '@dead' | '@host';

/** One thing one may do there. */
export interface Choice {
  text: string;
  /** Under it, smaller. */
  note?: string;
  /** Handed over. `coins` as a share of a quest's pay there, or an exact number of copper. */
  costs?: { coins?: number; copper?: number; goods?: Readonly<Record<string, number>> };
  gives: readonly FindEffect[];
  /** What one reads when it is done. */
  says: string;
  /** Minutes until it can be done again. Left out: once in a life. */
  again?: number;
  /** Does not settle the matter: the others can still be chosen. */
  open?: boolean;
}

/** [kind, metres right, metres forward, turn, size, height above the ground]. The front of a find looks towards +z. */
export type FindPiece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];

export interface FindKind {
  id: FindKindId;
  /** What such a thing is called in the book of finds, one and many. */
  one: string; many: string;
  sign: Sign;
  /** Ground it wants: all of `want` is weighed, `in` and `not` are orders. */
  want?: readonly Want[]; in?: readonly BiomeId[]; not?: readonly BiomeId[];
  /** Only so far from a road, metres. */
  road?: readonly [least: number, most: number];
  /** How many there should be for a country of five square kilometres, and at least and at most whatever its size. */
  per5: number; least: number; most: number;
  /** Metres to the next one of the same kind. */
  apart: number;
  /** Metres of level ground it needs. */
  room: number;
  /** Metres at which one has found it. */
  near: number;
  /** The key prompt, what stands over the bar, and how long it takes. 0: at once. */
  verb: string; doing: string; ms: number;
  /** Grown back after so many minutes. */
  again?: number;
  /** Nothing hostile comes near. */
  calm?: boolean;
  /** Every choice stands for itself, as in a shop. Left out: one decides, and that is that. */
  each?: boolean;
  /** Who guards it, there from the beginning. */
  guards?: readonly FoePick[];
  /** The body one presses F on, by its name in the character registry. Left out: nothing is drawn, the pieces are all there is. */
  body?: string;
}

/** What the author of a country writes for one find. Left out is what the kind says by itself. */
export interface FindText {
  name: string;
  /** Read there, in the window. Without it F does the one thing there is to do. */
  text?: string;
  /** What one reads when the one thing is done. */
  says?: string;
  choices?: readonly Choice[];
  /** Whoever stands there. */
  who?: { name: string; title: string; look: string };
  /** Said when there is nothing left to do. */
  after?: string;
  /** Hearts: in which area of the country it stands, and what one puts one's hand on there. Never change their order: the number is part of the id. */
  place?: string; thing?: StructureKind;
  /** Something of its own that comes with it. */
  gives?: readonly FindEffect[];
  /** Graves: who would want to know. `word` is what they say when one tells them. */
  kin?: { who: PersonId; word: string };
  /** Beasts, nests, dens: who. */
  foe?: EnemyId; guards?: readonly FoePick[];
  body?: string;
}
/** Pages, carved stones: found one by one, worth something when they are all there. */
export interface FindSet {
  id: string; name: string;
  /** Over the whole of it in the book. */
  blurb: string;
  kind: 'page' | 'stone';
  /** One text each, in the order they belong in. */
  parts: readonly string[];
  /** Read when the last one is there. */
  whole: string;
  gives: readonly FindEffect[];
}
export interface CountryFinds {
  region: RegionId;
  /** By kind: what the first one is, what the second. When there are more of them than texts, they begin again. */
  texts: Partial<Record<FindKindId, readonly FindText[]>>;
  sets: readonly FindSet[];
  /** What grows and lies in the ground there, and what swims. */
  yields: { herb: readonly Yield[]; ore: readonly Yield[]; fishing: readonly Yield[]; bees: Yield; fruit: readonly Yield[] };
  /** What a shrine leaves on one, by the ids of auras (data/auras.ts). */
  boons: readonly string[];
}
export interface Yield { good: string; name: string; /** Only here. */ in?: readonly BiomeId[]; /** How the plant or the vein looks. */ look?: StructureKind }

/** A row of the table the layout script writes. */
export type SpotRow = readonly [kind: FindKindId, n: number, x: number, z: number, yaw: number, level: number, /** Where its map leads, or whose map leads here: the number of the other. */ link?: number];

export interface FindDef {
  id: FindId; kind: FindKindId; region: RegionId;
  /** The number behind the kind: never used again for another one. */
  n: number;
  x: number; z: number; yaw: number;
  level: number;
  name: string;
  text: FindText;
  /** Which set it belongs to, and which part it is. */
  set?: { id: string; part: number };
  /** What one takes here again and again. */
  yields?: Yield;
  /** Maps: the find it leads to. Caches: the map that leads here. */
  link?: FindId;
}
