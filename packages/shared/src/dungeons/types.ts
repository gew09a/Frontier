import type { EnemyId } from '../data/enemies.ts';
import type { TelegraphShape, School } from '../data/types.ts';
import type { DungeonId } from './index.ts';
import type { SpoilsKind } from './spoils.ts';

/**
 * A dungeon as data. Nothing here is code: the server plays it, the client draws it, and both work out
 * the same ground from it (see ground.ts). docs/party.md explains how to write one.
 *
 * x east, z south, y up, in metres. yaw 0 looks south (+z), as everywhere.
 */
export type Pt = readonly [x: number, z: number];

// ── The building ────────────────────────────────────────────────────────────────

/** A convex piece of floor. All pieces together are where one can go; their common outline becomes the walls. */
export interface FloorPiece {
  room: string;
  /** Corners, in either order. Convex. */
  shape: readonly Pt[];
  y: number;
  /** A stair or slope: `y` at `from`, `to` at the other end. Runs along the straight line between the two points. */
  ramp?: { from: Pt; to: Pt; y: number };
  /** Raised or sunk with steps all round, this wide, instead of an edge. What is raised never cuts into what stands higher beside it. */
  steps?: number;
  /** What the steps begin at. Left out: the floor next to its first side. */
  base?: number;
  /** What it is paved with, when it is not what the room is. */
  paving?: string;
}

export type RoofKind = /** Ribbed stone. */ 'vault' | /** Low and round. */ 'barrel' | /** Beams and boards. */ 'timber' | /** It has come down: beams, holes and daylight. */ 'broken' | 'open';
export interface RoomDef {
  id: string;
  name: string;
  /** How high above y = 0 the walls end. */
  top: number;
  roof: RoofKind;
  /** Which walls, windows and light it gets (see the client's env/dungeon). */
  style: string;
  /** Which sheet of the map it is on, lowest first. */
  storey: number;
  /** For what is heard in it. */
  sound?: string;
}

export type GateKind = 'great_door' | 'door' | 'portcullis' | 'bars' | /** A wall that is not one. */ 'secret' | /** Water too deep to walk into. */ 'deep' | 'rubble';
/** Something that can bar the way. Shut, it is a wall both sides collide with; `deep` can be looked across. */
export interface GateDef { id: string; kind: GateKind; x: number; z: number; /** Along the wall it stands in. */ yaw: number; /** Width and height of the opening. */ w: number; h: number; open?: boolean }

export interface PoolDef {
  id: string;
  /** Convex pieces it covers. Floors that rise above the surface stay dry. */
  shapes: readonly (readonly Pt[])[];
  /** Named surfaces, heights above y = 0. */
  levels: Readonly<Record<string, number>>;
  start: string;
  /** What colour it is, and whether something shines in it: LOOKS in the client's env/dungeon/water.ts. `flour` lies dry in drifts, and glows before it catches. */
  look?: string;
}

/** A ring of floor that can turn, and takes along whoever stands on it. It does no harm: it makes the next thing on the floor harder to leave. */
export interface TurnDef { id: string; x: number; z: number; /** From this far out to that. What lies inside stands still. */ from: number; to: number; /** At its outer edge, m/s. A little below walking pace: up to 3.2. */ mps: number; /** How it looks: see TURNS in the client's env/dungeon/turns.ts. */ look?: string }

/**
 * A floor that goes up and down: a cage on a chain. It lies over a piece of floor written at the level it starts from. While it
 * goes, and where it does not stand, its gates are shut: `gates` says which are open at which level. Up to 3 m/s.
 */
export interface LiftDef { id: string; /** Convex. */ shape: readonly Pt[]; /** Heights above y = 0, by name. */ levels: Readonly<Record<string, number>>; start: string; gates?: Readonly<Record<string, readonly string[]>>; /** How it looks: see LIFTS in the client's env/dungeon/lifts.ts. */ look?: string }

/** Where the wind comes up out of the floor: whoever steps into it hangs in the air about `high` metres up for as long as he stays over it, and gets down by steering out of it. */
export interface VentDef { id: string; x: number; z: number; r: number; high: number; /** How fast it takes one up, m/s. */ up: number }

/** A part of the floor on which people are counted: `r` round it, or a rectangle along its yaw. */
export interface PanDef { id: string; x: number; z: number; r?: number; hx?: number; hz?: number; yaw?: number }

/** Furniture: drawn, and stood in the way of. `h` as for colliders: from 1.6 on it hides whoever is behind it. */
export interface PropDef { kind: string; x: number; z: number; yaw?: number; s?: number; /** Drawn only. */ soft?: boolean; /** Metres above the floor. */ lift?: number; /** Which of its looks. */ v?: number }

// ── What one can use ────────────────────────────────────────────────────────────

export type FixtureKind = /** A wedge under a prop, and a hammer. */ 'prop' | 'lever' | 'wheel' | 'chest' | 'book' | 'bell' | 'shrine' | 'exit';
export interface FixtureDef {
  id: string;
  kind: FixtureKind;
  name: string;
  x: number; z: number; yaw: number;
  /** On the key prompt. */
  verb: string;
  /** How long it takes. 0: at once. */
  ms: number;
  /** Does nothing until this has happened (see Rule.on), and says so. */
  needs?: string; else?: string;
  /** Chests: which of this dungeon's loot, for everyone by themselves. It belongs to whoever won the fight it `needs` or `waits` for. */
  loot?: string;
  /** Books and shrines: what is read. */
  text?: string;
  /** Can be used again and again. */
  again?: boolean;
  /** But not before this many ms have passed: a cloth has to be hung up again first. */
  rest?: number;
  /** Not there before this has happened. */
  waits?: string;
  /** Effect it leaves on whoever uses it. */
  aura?: string;
}

// ── Who lives there ─────────────────────────────────────────────────────────────

export interface PackMember { enemy: EnemyId; dx: number; dz: number; level?: number; /** Only there when at least this many players are. */ from?: number }
export interface PackDef {
  id: string;
  room: string;
  x: number; z: number; yaw?: number;
  /** Touch one, fight all. */
  members: readonly PackMember[];
  /** Walks back and forth along these points, together. */
  path?: readonly Pt[];
  /** Other packs that come running with it. */
  linked?: readonly string[];
  /** Not there before this has happened. */
  waits?: string;
  /** Strolls about this far from its place. */
  roam?: number;
}

export interface TrapDef {
  id: string;
  kind: 'jet' | 'flame' | 'spikes';
  shape: TelegraphShape;
  x: number; z: number; yaw: number;
  /** The clock: every `everyMs` it threatens for `warnMs` and then goes off for `onMs`. Runs from the moment the copy was made. */
  everyMs: number; warnMs: number; onMs: number; offsetMs: number;
  /** Share of full health, each time. */
  hurt: number;
  /** Quiet from this event on. */
  until?: string;
}

// ── What happens ────────────────────────────────────────────────────────────────

/** A number that depends on how many players there are: for one, for three, for five, and in between it is worked out. Or for each of them, where that will not do. */
export type PerPlayers = number | readonly [one: number, three: number, five: number] | readonly [one: number, two: number, three: number, four: number, five: number];

/** Things that move across a room and hurt whoever they touch. Position is a pure function of time, so everybody sees the same. */
export interface HazardDef {
  id: string;
  name: string;
  school: School;
  /** What touches: a line lies across its way, centred. A ring grows from `inner` size on. */
  shape: { k: 'bar'; w: number; d: number } | { k: 'disc'; r: number } | { k: 'ring'; from: number; to: number; thick: number } | { k: 'arm'; len: number; thick: number } | /** Everything but a circle: whoever is further away than that is in it, for as long as he is. Only in the rooms of its boss. */ { k: 'outside'; r: number };
  /** Share of full health. */
  hurt: number;
  /** Whoever is in the air when it passes is not touched. */
  jump?: boolean;
  /** Effect left on whoever it touches. */
  aura?: string;
  /** Pushes along its way, metres. */
  shove?: number;
  /** For drawing. */
  look: 'tide' | 'toll' | 'pages' | 'barrel' | 'light' | /** A jet out of a pipe: an arm. */ 'spout' | /** A slow roll of something thick: a bar. */ 'pour' | /** Wind along the floor: a bar. */ 'draught' | /** A ring of powder. */ 'powder' | /** Light one can touch: an arm. */ 'beam' | /** A tub on rails: a bar. */ 'tub' | /** What the roof lets go of: a disc. */ 'roof' | /** Clear air, and round it what is not: outside. */ 'air' | /** Wind with snow in it, a wall of it: a bar. */ 'gale';
}
export interface HazardRun {
  /** Id of a HazardDef. */
  hazard: string;
  /** From a mark, along a way, or round about. Bars look along `yaw`. */
  at: string; to?: string;
  /** For arms: turns, positive is clockwise from above. */
  turns?: number;
  seconds: PerPlayers;
  /** After it has been announced; meanwhile it is drawn where it will start. */
  warnMs: number;
  delayMs?: number;
}

export type Act =
  | { t: 'gate'; id: string; open: boolean }
  | { t: 'water'; pool: string; level: string; seconds: number }
  /**
   * The water is the blow. The boss casts `abil`, meanwhile the surface goes to `warn` and lights up; when the
   * cast ends it stands at `to`, and whoever has wet feet then gets the effects. After that it goes `back`.
   */
  | { t: 'flood'; pool: string; abil: string; warn: string; to: string; back: string; backSeconds: number }
  /** Whoever is talking: the boss, in fights. */
  | { t: 'say'; text: string }
  /** In big letters, for everybody inside. */
  | { t: 'banner'; text: string }
  | { t: 'checkpoint'; id: string }
  | { t: 'pack'; id: string }
  /** Adds, at these marks in turn. */
  | { t: 'summon'; enemy: EnemyId; count: PerPlayers; at: readonly string[]; /** Do not fight, but have to be dealt with. */ idle?: boolean }
  /** The boss uses this ability now, whatever its cooldown says. */
  | { t: 'cast'; abil: string }
  /** Warnings out of nowhere: at marks, or under players. */
  | { t: 'warn'; abil: string; at: readonly string[] | 'players'; /** How many of them; left out: all. */ count?: PerPlayers; staggerMs?: number }
  | { t: 'hazard'; runs: readonly HazardRun[] }
  /** Whatever began at these marks stops: somebody has shut the tap. */
  | { t: 'quell'; at: readonly string[] }
  /** One of these at random. For patterns that must not be learnt by heart. */
  | { t: 'oneOf'; acts: readonly (readonly Act[])[] }
  | { t: 'aura'; aura: string; on: 'boss' | 'players' }
  | { t: 'unaura'; aura: string; /** Left out: the boss. */ on?: 'boss' | 'players' }
  /** The boss walks to a mark and stays there for a while, or until told otherwise. */
  | { t: 'go'; mark: string; ms: number }
  /** For adds and packs: everybody of this kind, gone. */
  | { t: 'dismiss'; enemy: EnemyId }
  /** A floor begins to turn, or stops: 1 clockwise from above, -1 the other way, 0 stands. */
  | { t: 'turn'; floor: string; speed: number; seconds: number }
  /**
   * Weighed by where one stands. He casts `abil`; when he is done the heads on every pan are counted, sacks included. The fullest
   * is found heavy and gets `lands`, a warning like any other, in its middle: whoever stands there has to leave. All the
   * same, and nobody has to: then `even` follows.
   */
  | { t: 'weigh'; pans: readonly string[]; abil: string; lands: string; even?: readonly Act[] }
  /** A lift goes to one of its levels. In a fight: only a little, or whoever is on it is out of it. */
  | { t: 'lift'; lift: string; to: string; seconds: number }
  /** Somebody pulls the cord at `here`: if it is elsewhere it comes, and if it is here it goes `there`, after `boards` ms to get in. */
  | { t: 'call'; lift: string; here: string; there: string; boards: number; seconds: number }
  /** He casts `abil`, and whoever still moves in the last moment of it gets the effects. */
  | { t: 'still'; abil: string }
  /** So many heads more on a pan until it has been weighed: a sack, a stone. */
  | { t: 'load'; pan: string; n: number }
  | { t: 'wait'; ms: number };

/**
 * `on`: `boss:<id>:start|reset|down`, `use:<fixture>`, `pack:<id>:down`, `pool:<id>:<level>` and `lift:<id>:<level>` (it has got there),
 * `enter:<room>`, `adds:<enemy>:down` (the last of those called up has fallen), or a word of one's own. Several, separated by `+`: when all of them have happened.
 */
export interface Rule { on: string; do: readonly Act[] }

export interface PhaseDef {
  /** Begins when health falls to this share. The first one: 1. */
  below: number;
  /** Once, on entering. */
  enter?: readonly Act[];
  /** Instead of what the enemy usually does. */
  abilities?: readonly string[];
  gapMs?: readonly [number, number];
  /** Again and again while it lasts. */
  every?: readonly { ms: PerPlayers; first: number; do: readonly Act[] }[];
}
/**
 * The other of two. Both have a life of their own. Whoever of them is beaten first goes down on his knees and cannot be hurt; if
 * the other one still stands after `withinMs`, he gets up again with `share` of his health. The fight is measured, phased and
 * paid as one: a phase begins when what both have left together falls to its share.
 */
export interface TwinDef { enemy: EnemyId; x: number; z: number; yaw: number; withinMs: PerPlayers; share: number; /** Said by the one who is still up, and by the one who gets up again. */ falls?: string; rises?: string }
/**
 * He takes hold of somebody: one of his abilities, drawn on the ground like any other, leaves `aura` on whomever it strikes. Him he
 * carries in a straight line to the nearest of `to` while he casts `abil`, whose effects wait there. Free again: when his cast is
 * broken, or when he has lost `free` of his health since he took hold.
 */
export interface CarryDef { aura: string; abil: string; to: readonly string[]; free: PerPlayers; say?: string }
export interface BossDef {
  id: string;
  enemy: EnemyId;
  /** What the fight is called in the list, when that is not the name of whoever leads it. */
  name?: string;
  room: string;
  x: number; z: number; yaw: number;
  /** Optional ones do not count toward the end. */
  optional?: boolean;
  /** The last one: the dungeon is over when it falls. */
  last?: boolean;
  /** Rooms the fight may spread over, when it is not just the one. */
  arena?: readonly string[];
  /** Gates that shut when everybody is in, and open again after. */
  seals?: readonly string[];
  phases: readonly PhaseDef[];
  /** Rests longer or shorter between two abilities than others do against so many: a factor on paceScale. Some have more for everybody at once, others only for one. */
  pace?: PerPlayers;
  /** What a mistake costs in this fight, dearer or cheaper than in others against so many: a factor on mistakeScale. When he does all he can already and a party still laughs, this is the screw, and not `pace`. */
  dear?: PerPlayers;
  /** After this long it stops being a fair fight. */
  enrageMs: PerPlayers;
  /** Which of this dungeon's loot, for everyone by themselves. */
  loot: string;
  /** Not there before this has happened. */
  waits?: string;
  /** Two who must fall together: the other one. */
  twin?: TwinDef;
  /** Takes hold of people and carries them off. */
  carries?: CarryDef;
  /** A charge that ends beside one of these marks ends badly for whoever charged. */
  crash?: { abil: string; at: readonly string[]; within: number; aura: string; say?: string };
}

/**
 * What one player finds in a box, on a boss, or on whoever stands about (under the name of the enemy's own table).
 * How much of it, and how good, goes by how many have earned it: spoils.ts.
 */
export interface DungeonLoot {
  kind: SpoilsKind;
  /** Things from items/uniques/ that are only found here. */
  named?: readonly string[];
  /** Item level it works from. For whoever stands about it is his own. */
  level: number;
  coins: readonly [number, number];
  goods?: readonly (readonly [string, number])[];
}

export interface CheckpointDef { id: string; name: string; x: number; z: number; yaw: number }

export interface DungeonDef {
  id: DungeonId;
  name: string;
  /** Said when one walks in. */
  blurb: string;
  /** Said when the last boss is down. */
  ending: string;
  levels: readonly [number, number];
  /** For how many it is meant. Only advice: said at the door and in the window, and nobody is kept out. Left out: one to five. */
  party?: readonly [min: number, max: number];
  /** Where on the continent it is (Site.id), and where people stand after coming out, from the site. */
  site: string;
  rooms: readonly RoomDef[];
  floors: readonly FloorPiece[];
  gates: readonly GateDef[];
  pools: readonly PoolDef[];
  props: readonly PropDef[];
  turns?: readonly TurnDef[];
  lifts?: readonly LiftDef[];
  vents?: readonly VentDef[];
  pans?: readonly PanDef[];
  fixtures: readonly FixtureDef[];
  packs: readonly PackDef[];
  traps: readonly TrapDef[];
  bosses: readonly BossDef[];
  hazards: readonly HazardDef[];
  rules: readonly Rule[];
  /** Named places for scripts. */
  marks: Readonly<Record<string, { x: number; z: number; yaw?: number }>>;
  /** The first one is where one comes in. */
  checkpoints: readonly CheckpointDef[];
  loot: Readonly<Record<string, DungeonLoot>>;
}
