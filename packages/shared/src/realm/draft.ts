import type { BiomeId, RegionId } from '../continent/api.ts';
import type { ScatterKind, StructureKind } from '../frontier/layout.ts';
import type { GoodDef } from '../data/goods.ts';
import type { Rarity } from '../data/items.ts';
import type { ClassId, EnemyAbilityDef, School } from '../data/types.ts';
import type { GroundWish } from './grounds.ts';
import type { FigureDraft } from './figures.ts';
import type { HeartName } from './hearts.ts';
import type { RewardSlot } from './rewards.ts';

/**
 * What the author of a region writes. Everything here is plain data with short names; `region()` in
 * author.ts turns it into the tables the game works with. docs/content.md is the manual.
 */

// ── Places, said the way people say them ────────────────────────────────────────

export type Compass = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
/** What a spot should be like. `shore`: dry, but water close by. `shallows`: ankle deep to waist deep. */
export type Want = 'shore' | 'shallows' | 'road' | 'offroad' | 'wood' | 'open' | 'high' | 'low' | 'flat' | BiomeId;
/**
 * Never coordinates: the land may still move. `by` names a site of the land (its id, or 'town',
 * 'village#2', 'camp#3': the nth of that kind in this region), or a hub or area of this region.
 */
export interface At {
  by: string;
  /** So many metres in this direction. */
  dir?: Compass; dist?: number;
  /** Or toward another such place: a share of the way (0 to 1), and metres to the right (+) or left (-) of it. */
  toward?: string; share?: number; aside?: number;
  /** Looked for within so many metres (120) of there. The first counts most. */
  want?: Want | readonly Want[]; within?: number;
}

/** A piece of a camp: metres right of and before its middle, which way it turns, how big it is. */
export type Piece = readonly [kind: StructureKind, dx: number, dz: number, yaw?: number, s?: number];
export type CampLook = 'bare' | 'fire' | 'tents' | 'bandits' | 'graves' | 'barrow' | 'ruin' | 'farm' | 'fold' | 'nest' | 'warrens' | 'dig' | 'wreck' | 'stones' | 'shrine' | 'jetty' | 'gallows' | 'cart' | 'watch' | 'horde' | readonly Piece[];

export interface HubDraft {
  name: string;
  /** One line for the map and the sign when one first comes there. */
  blurb: string;
  /** A city has streets of its own, a ring and spokes, and three small squares ('quarter', 'quarter#2', 'quarter#3') besides the great one. */
  kind: 'city' | 'town' | 'village' | 'camp';
  at: At;
  /** What stands there, the most important first: the generator gives it the best place on the street. 'cottage*5' is five of them. */
  build: readonly string[];
  /** Around it, with a gate at every road. */
  wall?: 'palisade' | 'stone_wall' | 'fence' | 'hedge';
  /** One gate more, on this side, where no road leads out but everybody comes home. */
  postern?: Compass;
  guards?: number; villagers?: number;
  /** Is somewhere else next week: no track leads there, as one leads to every other place where people live. Its blurb says so. */
  roving?: true;
}
export interface PackDraft {
  /** One group: they stand together and fight together. */
  who: readonly string[];
  /** Odds against the other packs of the area. 1 if left out. */
  share?: number;
  /** Otherwise the area's: the lower one at its edge, the higher one in the middle. */
  levels?: readonly [number, number];
  roam?: number;
  /** Only where it is like this. */
  want?: Want;
}
export interface AreaDraft {
  name: string; blurb: string;
  /** Null: nothing hostile. */
  levels: readonly [number, number] | null;
  at: At;
  /** Metres from the middle to the edge, more or less. No area is a circle: it is stretched, turned and ragged by itself. */
  r: number;
  long?: number; turn?: Compass; ragged?: number;
  packs?: readonly PackDraft[];
  /** Metres between two groups. 40 if left out; 34 is as crowded as Briarvale. */
  every?: number;
  /** What the place is made of besides its camps (grounds.ts), most important first: `['farm*3', 'hedge_lane']`. */
  grounds?: readonly GroundWish[];
  /** The one thing it is known for (hearts.ts), near the middle, laid before everything else. */
  heart?: HeartName;
  /** Trees and stones that make it look like nowhere else: a row along its tracks, and so many of a kind in loose groups, where that kind likes to stand. */
  growth?: { along?: ScatterKind; about?: readonly (readonly [kind: ScatterKind, n: number, want?: Want])[] };
  /** A picture cut into the turf of a hillside here, to be seen from far away (figures.ts). */
  figure?: FigureDraft;
}
export interface CampDraft {
  area: string;
  /** Left out: somewhere in the area. */
  at?: At;
  /** So many of them, at least `apart` metres (55) from each other. */
  n?: number; apart?: number;
  look: CampLook;
  who?: readonly string[];
  levels?: readonly [number, number];
  /** Things that lie about in each of them, and how many. */
  things?: Readonly<Record<string, number>>;
}
/** Somebody with a name. */
export interface NamedDraft {
  enemy: string; level: number; area: string; at?: At; look?: CampLook;
  /** Friends who stand with them. */
  guards?: readonly string[];
  /** Minutes until they are back. 3 if left out. */
  every?: number;
  /** A rare one: it turns up at one of so many places, and nobody is sent after it. */
  places?: number;
}
/** They walk from one place to the other and back, along the road where there is one. */
export interface PatrolDraft { who: readonly string[]; level: number; from: string; to: string }

export interface PersonDraft {
  name: string; title: string;
  /** Their body, by its name in the character registry. */
  look: string;
  /** Hub or area they belong to. */
  at: string;
  /** In a hub: before the door of a building ('inn', 'cottage#2'), on the 'square', or at the 'gate'. */
  by?: string;
  /** Outside: where, and what they have around them ('fire'). */
  spot?: At; camp?: CampLook;
  vendor?: string;
  /** Everybody's, or one class's. */
  trainer?: ClassId | 'all';
  inn?: boolean;
  /** Coaches go from here to every stable one has been to. */
  stable?: boolean;
  /** Not a person but a board where work is posted. */
  board?: boolean;
  /** Said when there is nothing to be done; one of them each time. */
  lines: readonly string[];
  /** Tale → what they say instead once it is done. The last one that is done counts. */
  after?: Readonly<Record<string, readonly string[]>>;
}
export interface ThingDraft {
  name: string;
  /** On the key prompt, and over the bar while it lasts. */
  verb: string; doing: string;
  /** Its body in the character registry. */
  look: string;
  area: string;
  /** So many of them in the area, besides those in camps. */
  n?: number; at?: At; want?: Want; apart?: number;
  /** How long it takes, and seconds until the next one can have it. */
  ms?: number; back?: number;
}

// ── Enemies ─────────────────────────────────────────────────────────────────────

/** How somebody fights. Numbers follow from it, the level and the rank (see archetypes.ts). */
export type FightKind = /** Plain, in melee. */ 'fighter' | /** Quick and thin, comes with friends. */ 'swift' | /** Slow, and hits like a door. */ 'brute' | 'archer' | 'caster' | /** One of many: a third of anybody else. */ 'swarm';
export interface EnemyDraft {
  name: string; title?: string;
  kind: FightKind;
  rank?: 'normal' | 'elite' | 'champion' | 'boss';
  /** The lowest level it appears at. */
  level: number;
  body: string; scale?: number; tint?: readonly [hex: string, k: number];
  /** Shared ones (docs/content.md has the list) or the region's own. */
  abilities: readonly string[];
  /** What its blows are made of. */
  school?: School;
  hide?: 'bare' | 'leather' | 'mail' | 'stone';
  /** Its pockets: a spoils table, shared or the region's own. */
  carries: string;
  /** What gear drops: a table of items/tables.ts. Left out, it follows from the rank, and animals have little. */
  loot?: string;
  /** Where the kind does not fit, as factors. */
  tough?: number; fierce?: number;
  /** Walking and running, m/s. */
  speed?: number; chase?: number;
}
export type AbilityDraft = Omit<EnemyAbilityDef, 'id' | 'desc'>;

// ── Tales ───────────────────────────────────────────────────────────────────────

/** One of several is enough: those with the same word in `or`. `mark` is what one has decided with it, `given` is only for whoever decided so. Shorter: `either` in author.ts. */
export type Deciding = { or?: string; mark?: string; given?: string };
export type GoalDraft = Deciding & (
  /** A find, by its whole id or by the short one of this country: 'grave_2'. */
  | { t: 'find'; id: string; label: string }
  | { t: 'kill'; enemies: readonly string[]; count: number; label: string; area: string; /** In a dungeon: its id. `area` is where one goes in. */ inside?: string }
  | { t: 'collect'; from: readonly string[]; chance: number; count: number; label: string; area: string; inside?: string }
  | { t: 'use'; thing: string; count: number; label: string; area: string }
  | { t: 'talk'; label: string; who?: string; says?: string; /** One's own words, on a button. */ say?: string }
  | { t: 'explore'; area: string; at?: At; r?: number; label: string }
  | { t: 'useOn'; tool: string; doing: string; enemies: readonly string[]; when: 'weak' | 'dead'; count: number; label: string; area: string }
  | { t: 'defend'; thing: string; waves: readonly (readonly string[])[]; level: number; label: string; area: string }
  | { t: 'escort'; who: string; to: string; waves: readonly (readonly string[])[]; level: number; label: string; says?: string }
  /** A hold of the Host (war/defs.ts) is free: whoever has freed it, and also if it was before. */
  | { t: 'hold'; id: string; label: string }
  /** Set foot in an area of this region, or on the ground of a hold, whoever has it. */
  | { t: 'enter'; area: string; label: string } | { t: 'enter'; hold: string; label: string });

/** What it pays besides experience and coin. */
export interface PayDraft {
  /** One piece, or two or three to choose from. Each is made for the class of whoever asks. */
  gear?: RewardSlot | readonly RewardSlot[];
  /** 'uncommon' if left out. Item level: the tale's, one more when it is hard. */
  rarity?: Rarity; ilvl?: number;
  goods?: Readonly<Record<string, number>>;
  /** Something there is only one of, by class (items/uniques): instead of gear. For the end of a country's thread. */
  named?: Readonly<Record<ClassId, string>>;
}
export interface TaleDraft {
  level: number; name: string; giver: string;
  /** Whoever wants to hear about it. Left out: the giver. */
  ender?: string;
  minLevel?: number;
  after?: readonly string[];
  /** Said when they ask, while it is under way, and when it is done. */
  text: string; wait: string; done: string;
  /** Called after one who has said yes, and after one who has handed it in: one sentence or two, for the way (server world/vale/calls.ts). */
  calls?: string; cheers?: string;
  /** How it ends instead, for whoever has decided on this (`mark`). */
  ends?: Readonly<Record<string, { done: string; cheers?: string }>>;
  /**
   * Which page this is of the thread that leads through the country, from its first door to its last (`thread` of the region). Whoever has what he needs is led there next.
   * What is two levels below him he is not asked to do: whoever comes at fourteen begins on the page for fourteen. Only the first and the last page never grow old.
   */
  page?: number;
  /** Finished, it opens the stables of another place (`'highmarch:stanmoor'`): coaches go there from any stable from then on, though one has never been. For the last page of a thread. */
  opens?: string;
  /** What is to be done. A list of lists: one stage after the other. */
  goals: readonly GoalDraft[] | readonly (readonly GoalDraft[])[];
  pay?: PayDraft;
  /** 1 is an ordinary one. An errand 0.4, the end of a chain 1.6. */
  weight?: number;
  /** Better not alone. */
  hard?: boolean;
  /** Meant for so many. */
  group?: number;
  classId?: ClassId;
}
/** Work from a board: it can be done again after a while. */
export interface TaskDraft extends Omit<TaleDraft, 'giver' | 'ender' | 'after' | 'classId'> { board: string; /** Minutes until it is posted again. 20 if left out. */ every?: number; after?: readonly string[] }

export interface VendorDraft { title: string; goods: readonly string[]; /** Gear, made for the class of whoever asks. */ racks?: readonly { slots: readonly RewardSlot[]; ilvl: number; rarity: Rarity }[] }
export type GoodDraft = Omit<GoodDef, 'id' | 'price' | 'minLevel'> & Partial<Pick<GoodDef, 'price' | 'minLevel'>>;
export interface SpoilsDraft { coins: 'none' | 'some' | 'more' | 'many'; goods: readonly (readonly [string, number])[] }

export interface RegionDraft {
  id: RegionId;
  hubs: Readonly<Record<string, HubDraft>>;
  areas: Readonly<Record<string, AreaDraft>>;
  /** Between the areas. Level and number follow from what lies near. */
  /** How newcomers get here: from a hub of its own, or from the neighbour whose road they take, to the first houses. Along it nobody is stronger than the country begins (entry.ts). */
  entry?: readonly { from: string; to: string }[];
  /** Cart tracks between two hubs that no road of the land joins, or from a hub `to: 'road'`, whichever is nearest on foot (lanes.ts). */
  lanes?: readonly { from: string; to: string }[];
  wild: { packs: readonly PackDraft[]; every?: number; /** So many of a hundred packs that would attack let people pass instead, on top of those that do so everywhere. */ calm?: number; /** What stands between the places, thinly: most of it in sight of a road. */ grounds?: readonly GroundWish[]; /** Tall grounds, each of them put up where the longest piece of road sees nothing one could steer by. */ landmarks?: readonly GroundWish[] };
  camps?: readonly CampDraft[];
  named?: readonly NamedDraft[];
  patrols?: readonly PatrolDraft[];
  people: Readonly<Record<string, PersonDraft>>;
  things: Readonly<Record<string, ThingDraft>>;
  enemies: Readonly<Record<string, EnemyDraft>>;
  /** Who and what is down in its caves. Where they are the cave says itself (shared/caves), so none of it is part of the plan, and nothing has to be baked for it. */
  below?: { people?: Readonly<Record<string, PersonDraft>>; things?: Readonly<Record<string, ThingDraft>>; enemies?: Readonly<Record<string, EnemyDraft>> };
  abilities?: Readonly<Record<string, AbilityDraft>>;
  goods?: Readonly<Record<string, GoodDraft>>;
  spoils?: Readonly<Record<string, SpoilsDraft>>;
  vendors?: Readonly<Record<string, VendorDraft>>;
  tales: Readonly<Record<string, TaleDraft>>;
  /** What stands over a page of its thread, in the country's own words: `{n}` is this page, `{of}` how many there are. */
  thread?: string;
  tasks?: Readonly<Record<string, TaskDraft>>;
}
