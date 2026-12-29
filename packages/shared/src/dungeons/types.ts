import type { EnemyId } from '../data/enemies.ts';
import type { Doing } from '../data/pastimes.ts';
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
/** A knot in a line: a place, and a height (way, band), a depth (bed) or how much is added (ridge). */
export type Knot3 = readonly [x: number, z: number, y: number];

/**
 * One above the other: whatever says `tier` lies on a tier of that name, everything else on the ground. x and z are always the true
 * place. Which one somebody is on is decided by his feet. docs/dungeon-ground.md
 */
export interface OnTier { tier?: string }

/** What an outline is where nothing carries on. */
export type EdgeKind =
  /** Masonry up to the room's `top`. */
  | 'wall'
  /** The same for feet and eyes, as high as whoever draws it likes. */
  | 'rock'
  /** 1.1 m: nobody gets over it, one sees and shoots over it. */
  | 'parapet'
  /** 0.5 m: whoever wants to jumps over it. */
  | 'kerb'
  /** Nothing: one falls. */
  | 'open';

// ── The land ────────────────────────────────────────────────────────────────────

/** Sculpted ground on a grid: valleys, terraces, streets that fall and bend, scree, islands of rock. Triangles split along (0,0)-(1,1), as in heightfield.ts. */
export interface LandDef extends OnTier {
  /** The room it is, where `places` does not say otherwise. */
  room: string;
  /** In order, as many corners as it takes; it may bend in. */
  outline: readonly Pt[];
  /** Metres between two corners of the grid. Left out: 1, and 2 for a piece of the country, whose own grid that is. */
  cell?: 0.5 | 1 | 2;
  /** What it is before anything is done to it. */
  y: number;
  /**
   * A piece of the country as it lies there: x and z are the country's own numbers, and so is the height, to the point (`y` is added to it: 0).
   * What one sees from the road outside and what one walks on inside is one thing. `forms` work on it as on any other land.
   * `grows`: its trees and rocks stand there too, but not under floors and not in `cleared`.
   */
  country?: { grows?: boolean; cleared?: readonly (readonly Pt[])[] };
  /** One after the other, as with a spade: the later one works on what the earlier ones have left. */
  forms: readonly LandForm[];
  /** Parts of it that are other rooms: the later one wins. */
  places?: readonly { room: string; shape: readonly Pt[] }[];
  /** What it is covered with. Left out: earth. */
  paving?: string;
  /** Left out: rock. */
  edge?: EdgeKind;
  /** For single sides: by the corner the side begins at. */
  sides?: Readonly<Record<number, EdgeKind>>;
}
export type LandForm =
  /** Flat at `y` inside, and over into what lies round it within `bank` metres. bank 0: a cliff, one cell wide. */
  | { k: 'level'; shape: readonly Pt[]; y: number; bank: number; paving?: string }
  /** Tilted: y[0] at `from`, y[1] at `to`. */
  | { k: 'slope'; shape: readonly Pt[]; from: Pt; to: Pt; y: readonly [from: number, to: number]; bank: number; paving?: string }
  /** A street, a causeway: level across, along knots with a height each. */
  | { k: 'way'; line: readonly Knot3[]; wide: number; bank: number; paving?: string }
  /** Dug out along a line, by so much: a stream, a ditch. */
  | { k: 'bed'; line: readonly Knot3[]; wide: number; bank: number; paving?: string }
  /** Added on: a spoil heap, scree. `flat`: how much of its radius is level on top. */
  | { k: 'heap'; x: number; z: number; r: number; h: number; flat?: number; paving?: string }
  /** Added on along a line: a dyke, a spur. */
  | { k: 'ridge'; line: readonly Knot3[]; wide: number; paving?: string }
  /** Uneven by so much, in waves so long. */
  | { k: 'rough'; amp: number; wave: number; shape?: readonly Pt[]; seed?: number }
  /** Nobody gets in there: a stack, a pillar, an island. */
  | { k: 'rock'; shape: readonly Pt[]; edge?: EdgeKind }
  /** Only what it is covered with. */
  | { k: 'cover'; shape: readonly Pt[]; paving: string };
/** Whoever comes below `y` there is brought back. */
export interface DeepDef {
  id: string;
  /** Left out: wherever there is nothing else. */
  shapes?: readonly (readonly Pt[])[];
  y: number;
  /** To where he last stood firmly, or to a mark. Left out: the edge. */
  back?: string;
  /** After this long. Left out: 900. */
  ms?: number;
  /** Share of full health. */
  hurt: number;
  /** Only until this has happened (`pool:lake:low`): then one walks about where it was. */
  until?: string;
  /** Only from this on: a sea that has come in. */
  from?: string;
  /** Only while a clock is in this phase: a swell. */
  during?: ClockPhase;
  /** For drawing. */
  look?: string;
}

// ── The building ────────────────────────────────────────────────────────────────

/** A convex piece of floor. All pieces together are where one can go; their common outline becomes the walls. */
export interface FloorPiece extends OnTier {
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
  /** Four corners, a stretch of a way or of a winding stair: `y` along the first side (corners 0 and 1), this along the opposite one (2 and 3). */
  rise?: number;
  /** What its outline is where nothing carries on. Left out: a wall. */
  edge?: EdgeKind;
  /** For single sides: by the corner the side begins at. */
  sides?: Readonly<Record<number, EdgeKind>>;
}

export type RoofKind = /** Ribbed stone. */ 'vault' | /** Low and round. */ 'barrel' | /** Beams and boards. */ 'timber' | /** It has come down: beams, holes and daylight. */ 'broken' | /** A cavern's. */ 'rock' | /** A river, or a mere, standing over it. */ 'water' | 'open';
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
  /** Which district it belongs to: a word for light, air and sound beyond `style`. */
  district?: string;
}

export type GateKind = 'great_door' | 'door' | 'portcullis' | 'bars' | /** A wall that is not one. */ 'secret' | /** Water too deep to walk into. */ 'deep' | 'rubble';
/** Something that can bar the way. Shut, it is a wall both sides collide with; `deep` can be looked across. */
export interface GateDef extends OnTier { id: string; kind: GateKind; x: number; z: number; /** Along the wall it stands in. */ yaw: number; /** Width and height of the opening. */ w: number; h: number; open?: boolean }

export interface PoolDef extends OnTier {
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
export interface TurnDef extends OnTier { id: string; x: number; z: number; /** From this far out to that. What lies inside stands still. */ from: number; to: number; /** At its outer edge, m/s. A little below walking pace: up to 3.2. */ mps: number; /** How it looks: see TURNS in the client's env/dungeon/turns.ts. */ look?: string }

/** A piece of floor that goes up and down: a hoist, a raft on a swell, the tip of a bough. It is a tier of its own: one steps onto it where it lies level with something. Enemies do not take it. */
export interface LiftDef {
  id: string; room: string;
  /** Convex. */
  shape: readonly Pt[];
  /** Named heights. */
  levels: Readonly<Record<string, number>>;
  start: string;
  /** Four corners: it leans, so much higher along the side opposite the first (corners 2 and 3). */
  rise?: number;
  /** At these levels it carries nobody: a sail that has gone slack, a trapdoor. While it goes there it sinks under those who stand on it, and that is all the warning they get besides what one sees. */
  loose?: readonly string[];
  /** Share of a life it costs to fall through it then, instead of what the height would cost. */
  costs?: number;
  /** From one level to another. */
  seconds: number;
  /** Goes by itself: to this level when a clock comes into that phase. Without it acts send it. */
  by?: { clock: string; at: Readonly<Record<string, string>> };
  /** Gates that stand open only while it stands at that level. */
  gates?: Readonly<Record<string, readonly string[]>>;
  paving?: string; look?: string;
}
/** Air that comes up out of the floor. Up: whoever steps in is taken along at so many m/s. Down (negative): whoever falls through it falls no faster than that, and it costs nothing to land. Between these two heights. */
export interface VentDef { id: string; x: number; z: number; r: number; from: number; to: number; mps: number; during?: ClockPhase; look?: string }
/** Wind across a place: carries whoever is in the air, m/s. On his feet nobody feels it. */
export interface WindDef { id: string; shapes: readonly (readonly Pt[])[]; blows: { readonly x: number; readonly z: number }; during?: ClockPhase; /** Quiet from this event on. */ until?: string }

/** A part of the floor on which people are counted: `r` round it, or a rectangle along its yaw. */
export interface PanDef extends OnTier { id: string; x: number; z: number; r?: number; hx?: number; hz?: number; yaw?: number }

/** Furniture: drawn, and stood in the way of. `h` as for colliders: from 1.6 on it hides whoever is behind it. */
export interface PropDef extends OnTier { kind: string; x: number; z: number; yaw?: number; s?: number; /** Drawn only. */ soft?: boolean; /** Metres above the floor. */ lift?: number; /** Which of its looks. */ v?: number }

// ── What one can use ────────────────────────────────────────────────────────────

export type FixtureKind = 'lever' | 'wheel' | 'chest' | 'book' | 'bell' | 'shrine' | 'exit' | /** No body of its own: whatever stands there anyway is what one takes hold of. */ 'thing';
export interface FixtureDef extends OnTier {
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
  /** Chests, and whatever else one finds something in: which of this dungeon's loot, for everyone by themselves. It belongs to whoever won the fight it `needs` or `waits` for. */
  loot?: string;
  /** Books and shrines: what is read. */
  text?: string;
  /** Can be used again and again. */
  again?: boolean;
  /** Not there before this has happened. */
  waits?: string;
  /** And gone once that has. */
  until?: string;
  /** Can be taken hold of only while a clock is in this phase, and only then is anybody asked. */
  during?: ClockPhase;
  /** Effect it leaves on whoever uses it. */
  aura?: string;
  /** Not while somebody inside has that effect already: there is only one of it. */
  lone?: boolean;
  /** Only for whoever has this effect; everybody else reads `else`. */
  wears?: string;
  /** Chests: belongs to whoever did this first (`use:<fixture>`), and to nobody else. */
  mine?: string;
  /** Brings whoever uses it to this mark: a rope, a ladder, a crane. */
  leads?: string;
  /** And this is the way there, so many seconds of it: he hangs, sits or lies, and looks about. Nobody strikes him meanwhile, and he strikes nobody. Its last knot is where `leads` is. */
  rides?: RideDef;
}
/** x, z and height of whoever is on it. */
export interface RideDef {
  line: readonly Knot3[]; seconds: number;
  /** Casts off so many ms after somebody has got on, and takes along whoever stands within 4 m then. Left out: at once, with him alone. */
  boards?: number;
  /** Metres between two who are on it together. */
  apart?: number;
  /** For drawing: what they are on, and how they are on it. */
  look?: string; pose?: Doing | /** On his back, as the dead do. */ 'lies';
}

// ── What the whole place goes by ────────────────────────────────────────────────

/** A bell, a wheel, a swell: phases in turn, for as long as the copy lasts. Worked out from the time alone, by both sides, so nobody is told anything until an act turns it. */
export interface ClockDef {
  id: string;
  /** A name may come more than once in a round; an act that sets the clock to it means the first. */
  phases: readonly { id: string; ms: number }[];
  /** How far into its round it is when the copy is made, ms. */
  at?: number;
  /** Stands there until an act starts it. */
  stopped?: boolean;
  /** For drawing and sound. */
  look?: string;
}
/** A clock and one of its phases: 'bell:still'. */
export type ClockPhase = `${string}:${string}`;

/** A hand on how well those who live here notice things. All hands that are on somebody at the same time are multiplied. */
export interface SenseDef {
  id: string;
  /** Whose. Left out: everybody's. */
  packs?: readonly string[]; rooms?: readonly string[]; districts?: readonly string[];
  /** Times as far as they see otherwise. */
  see?: number;
  /** Below a half they answer no call. */
  hear?: number;
  /** Times as fast on their rounds. 0: they stand. */
  pace?: number;
  /** On while a clock is in this phase. Without it an act turns it. */
  during?: ClockPhase;
  /** On for so long after this pack has come within so many metres of them, on its round. */
  near?: { pack: string; m: number; ms: number };
}

/** A line on the floor. Whoever steps over it says `line:<id>`, each time; whoever jumps over it does not. */
export interface LineDef extends OnTier { id: string; from: Pt; to: Pt; /** Lies there until this has happened. */ until?: string; look?: string }

/** Whoever has kept still for `ms` within `m` metres of one of these, and is in no fight, is not noticed. */
export interface HidingDef { /** Kinds of furniture. */ by: readonly string[]; m: number; ms: number; /** What everybody sees lying over him meanwhile. Left out: nothing, and only he himself is told. */ look?: 'sheet' }

/** Somebody who is nobody's enemy and has something to do. He is only drawn: the browser works out from the time where he is. */
export interface FolkDef extends OnTier {
  id: string;
  /** What he looks like: an enemy's body, or one of the townspeople's. 'none': nobody, only what there is `with` him. */
  look: string;
  room: string;
  x: number; z: number; yaw?: number;
  doing?: Doing;
  /** Only stops with `ms`. */
  round?: RoundDef;
  /** Comes when this has happened, and goes when that has. */
  waits?: string; until?: string;
  /** On water, on a roof: so high, whatever lies there. */
  y?: number;
  /** Flesh and blood. Left out: pale, and one sees through him, so that nobody takes him for an enemy. */
  solid?: boolean;
  /** He is carried along his round and does not walk it: a boat has him. */
  carried?: boolean;
  /** He carries a light of his own, so high over his feet: one sees it from the other end of the valley. */
  lamp?: number;
  /** What he says to himself when somebody stands beside him, one of them each time. */
  says?: readonly string[];
  /** His time runs by this clock from the moment it was started, and he goes his way once and stays where it ends. Left out: from when somebody came in, for ever. */
  clock?: string;
  /** Smaller or taller than his kind, and a wash over it. */
  size?: number; tint?: readonly [colour: string, much: number];
  /** What he pushes or carries: a kind of furniture, so many metres before him, to his left and over the ground. It is seen from further off than he is. */
  with?: { kind: string; ahead?: number; side?: number; up?: number; v?: number; /** It is a light, so high over the ground: one sees its glow from the other end of the valley. */ light?: number };
}

// ── Who lives there ─────────────────────────────────────────────────────────────

export interface PackMember { enemy: EnemyId; dx: number; dz: number; level?: number; /** Only there when at least this many players are. */ from?: number; /** What he is at, when it is not what the others are at. */ doing?: Doing; /** Which way he looks, when it is not where the pack does. */ yaw?: number }
/** A round one can watch from the other end of the valley and learn: over slopes, stairs and bridges, a thousand metres if need be. Only what is written here holds them up, and a fight. */
export interface RoundDef {
  /** Corners. In between they go straight where they can, and round things where they cannot. The third says on which tier it lies, when it is not the one the pack is on ('ground' is one, too). */
  line: readonly (readonly [x: number, z: number, tier?: string])[];
  /** From the last corner on to the first one, instead of back the way they came. */
  ring?: boolean;
  /** Their way is looked up as if every gate stood open: they have the keys, and go through one that is shut. Left out: round it, where there is a way round. */
  gates?: 'open';
  /** So many metres along it they are when somebody comes in: two on the same round, at opposite ends. */
  at?: number;
  /** m/s. Left out: 1.7. */
  pace?: number;
  /** One behind the other, so many metres apart. Left out: beside each other as `members` has them. */
  file?: number;
  /** The last of them walks by himself: so far to the side, so far behind. */
  last?: { aside: number; behind: number };
  /** Where they stand still: at this corner, for so long, or until a clock is in this phase. `word`: `round:<pack>:<word>` happens when they get there, each time. */
  stops?: readonly { at: number; ms?: number; until?: ClockPhase; word?: string; doing?: Doing }[];
  /** They stand still while a clock is in this phase. */
  halts?: ClockPhase;
}
/** One of them calls for help as soon as they fight: a cast over his head like any other. Broken off, or he is dead before it is out: nobody comes. */
export interface CallDef {
  packs: readonly string[];
  /** What he casts: 'e_shout', 'e_whistle', 'e_horn', 'e_ring_alarm' (dungeons/calls.ts) or one of one's own. */
  abil: string;
  /** Who: his place in `members`. Left out: the first one. */
  by?: number;
  /** So long after they have noticed somebody. Left out: at once. */
  afterMs?: number;
}
export interface PackDef extends OnTier {
  id: string;
  room: string;
  x: number; z: number; yaw?: number;
  /** Touch one, fight all. */
  members: readonly PackMember[];
  /** Walks back and forth along these points, together. For a wide place: `round`. */
  path?: readonly Pt[];
  round?: RoundDef;
  /** Other packs that come running with it. */
  linked?: readonly string[];
  /** And those one can keep from coming. */
  calls?: CallDef;
  /** What they are at while nobody disturbs them. */
  doing?: Doing;
  /** How far off they notice somebody, metres. Left out: as their kind does. */
  sight?: number;
  /** Notices nobody who does not walk into it, and answers no call: always, or while a clock is in this phase. */
  sleeps?: boolean | ClockPhase;
  /** Not there before this has happened. */
  waits?: string;
  /** Strolls about this far from its place. */
  roam?: number;
  /** Nobody's enemy: starts nothing, and nobody can hurt it. */
  friend?: boolean;
  /** Lies so many metres over the floor, on a bed or a table, until it is told to follow somebody or to stay (`follow`). */
  up?: number;
}

export interface TrapDef extends OnTier {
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
  /** Goes off only while a clock is in this phase. */
  during?: ClockPhase;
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
  shape: { k: 'bar'; w: number; d: number } | { k: 'disc'; r: number } | { k: 'ring'; from: number; to: number; thick: number } | { k: 'arm'; len: number; thick: number };
  /** Share of full health. */
  hurt: number;
  /** Whoever is in the air when it passes is not touched. */
  jump?: boolean;
  /** Effect left on whoever it touches. */
  aura?: string;
  /** Pushes along its way, metres. */
  shove?: number;
  /** For drawing. */
  look: 'tide' | 'toll' | 'pages' | 'barrel' | 'light';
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
  /** `spares`: a pack. It does not shut while that one fights; the next time, then. */
  | { t: 'gate'; id: string; open: boolean; spares?: string }
  | { t: 'water'; pool: string; level: string; seconds: number }
  /**
   * The water is the blow. The boss casts `abil`, meanwhile the surface goes to `warn` and lights up; when the
   * cast ends it stands at `to`, and whoever has wet feet then gets the effects. After that it goes `back`.
   */
  | { t: 'flood'; pool: string; abil: string; warn: string; to: string; back: string; backSeconds: number }
  /** Whoever is talking: the boss, in fights. Or `by`: a boss whom nobody disturbs, the first of a pack, or its last one. */
  | { t: 'say'; text: string; by?: string; last?: boolean }
  /** Heard by whoever is within so many metres of a mark, and nobody is to be seen who says it. */
  | { t: 'voice'; text: string; at: string; m: number; /** It is this boss's, and in a fight he has other things to say. */ by?: string }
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
  /** One of these at random. For patterns that must not be learnt by heart. */
  | { t: 'oneOf'; acts: readonly (readonly Act[])[] }
  | { t: 'aura'; aura: string; on: 'boss' | 'players' }
  | { t: 'unaura'; aura: string; /** From everybody inside, and not from the boss. */ on?: 'players' }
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
  /** So many heads more on a pan until it has been weighed: a sack, a stone. */
  | { t: 'load'; pan: string; n: number }
  | { t: 'wait'; ms: number }
  /** Sets a clock to the beginning of a phase, starts it or stops it. */
  | { t: 'clock'; id: string; to?: string; run?: boolean }
  /** Sends a lift to one of its levels. */
  | { t: 'lift'; lift: string; to: string; seconds?: number }
  /** A cord beside a lift: it comes to `here` if it is elsewhere, and otherwise waits so long for whoever gets in and goes to `there`. While it goes nobody is listening. */
  | { t: 'cord'; lift: string; here: string; there: string; boards: number }
  /** Puts a hand on their senses, for so long, or takes it off again. */
  | { t: 'senses'; id: string; on: boolean; ms?: number }
  /** A pack goes to a mark, stays there for so long and goes back to what it was at. If it is fighting, or gone, nothing happens. `breaks`: it leaves a fight for it, unhealed, and until it is there nobody can touch it. */
  | { t: 'send'; pack: string; to: string; ms: number; breaks?: true }
  /** Everybody of these packs, or a boss by his id, comes for whoever is nearest to them, however far off. */
  | { t: 'rouse'; packs: readonly string[] }
  /** They turn their heads to a mark for so long, whoever of them has nothing better to do. */
  | { t: 'face'; packs: readonly string[]; mark: string; ms: number }
  /** He is not beaten and does not want to fight any more: he counts as down, with all that follows from it, and stays where he is. `boss:<id>:peace` happens first. */
  | { t: 'peace'; boss: string }
  /** From now on no pack in the place is anybody's enemy. Of the bosses only the last one still looks for a fight. */
  | { t: 'truce' }
  /** This pack is not there any more, and `gone:<pack>` happens. `unseen`: not while anybody sees it; then nothing happens. */
  | { t: 'gone'; pack: string; unseen?: boolean }
  /** Runs after whoever did this first (`use:<fixture>`), or whoever remembers the place (`been`), wherever he goes. Without `who` it stays where it is. */
  | { t: 'follow'; pack: string; who?: string }
  /** Only if all of `has` has happened, and nothing of `not`. How the place remembers what has been left out. */
  | { t: 'if'; has?: string; not?: string; do: readonly Act[]; else?: readonly Act[] }
  /** Says a word of one's own, for other rules, for whatever `waits`, and for `if`. */
  | { t: 'word'; word: string }
  /** The boss has had enough and goes: he is gone, his doors open, and `boss:<id>:away` happens instead of `down`. */
  | { t: 'away' };

/**
 * `on`: `boss:<id>:start|reset|down`, `use:<fixture>`, `pack:<id>:down`, `pool:<id>:<level>` (it has got there),
 * `enter:<room>`, `adds:<enemy>:down` (the last of those called up has fallen), or a word of one's own. Several, separated by `+`: when all of them have happened.
 * `boss:<id>:peace`, and `been` when somebody comes in who remembers the place (DungeonDef.leaves).
 * Each time anew: `beside:<id>`, `guise:off` when somebody has lost his disguise, `clock:<clock>:<phase>` when it begins, `line:<line>`, `round:<pack>:<word>`, `ride:<fixture>` when it has got there, `lift:<lift>:<level>`. With a `+`: each time, once the others have happened.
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
export interface BossDef extends OnTier {
  id: string;
  enemy: EnemyId;
  room: string;
  x: number; z: number; yaw: number;
  /** Optional ones do not count toward the end. */
  optional?: boolean;
  /** The last one: the dungeon is over when it falls. */
  last?: boolean;
  /** Rooms the fight may spread over, when it is not just the one. */
  arena?: readonly string[];
  /** Gates that shut when everybody is in, and open again after. In a wide place whoever comes against one from outside is let in to the others. */
  seals?: readonly string[];
  phases: readonly PhaseDef[];
  /** Rests longer or shorter between two abilities than others do against so many: a factor on paceScale. Some have more for everybody at once, others only for one. */
  pace?: PerPlayers;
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
  /** One of these, always, and nothing by chance. */
  sure?: readonly string[];
}

/** Whoever has this effect is taken for one of them, for as long as he behaves like one: he does not jump, cast, draw or run, and stands while a clock is in this phase. Then he loses it, and for so long after that nobody has quite understood yet. */
export interface GuiseDef { aura: string; still: ClockPhase; graceMs: number; /** Said to him when it is gone. */ off: string }
/** Somebody has come within so many metres of the last one of a pack that minds its own business. Says `beside:<id>`, once for each time he comes. */
export interface BesideDef { id: string; pack: string; m: number; /** Only of whoever has this effect; or only while a clock is in this phase. */ wears?: string; during?: ClockPhase }

export interface CheckpointDef extends OnTier { id: string; name: string; x: number; z: number; yaw: number; /** Whoever is in one of these rooms wakes up here, however near another one lies as the crow flies. */ serves?: readonly string[] }

export interface DungeonDef {
  id: DungeonId;
  name: string;
  /** Said when one walks in. */
  blurb: string;
  /** Said when the last boss is down. */
  ending: string;
  levels: readonly [number, number];
  /** What its door says to whoever knocks and is still `below` that level. Once: when he knocks again, it opens. */
  warns?: { below: number; text: string };
  /** For how many it is meant. Only advice: said at the door and in the window, and nobody is kept out. Left out: one to five. */
  party?: readonly [min: number, max: number];
  /** Where on the continent it is (Site.id), and where people stand after coming out, from the site. */
  site: string;
  /** Where its door stands, for whoever has no site there; and which of the fronts stands over it (fronts.ts), when it is not its own. */
  /** Milder or harsher than the one table for all dungeons says (scaling.ts), for one to five: health, how hard they hit, and what a mistake costs. Left out: as it says. */
  mild?: Readonly<Record<'health' | 'power' | 'mistake', readonly [number, number, number, number, number]>>;
  at?: { readonly x: number; readonly z: number; readonly yaw: number }; front?: string;
  rooms: readonly RoomDef[];
  floors: readonly FloorPiece[];
  lands?: readonly LandDef[];
  /** What it costs to fall: a share of full health for every metre beyond the first ones. Left out: see FALLS. Never the whole of what is left. */
  falls?: { free: number; per: number; most: number };
  deeps?: readonly DeepDef[];
  /** Two or three parts one can stop between. */
  stretches?: readonly { id: string; name: string; rooms: readonly string[] }[];
  /** Pages of the map. Left out: one for each `storey`. */
  sheets?: readonly { id: string; name: string; rooms: readonly string[] }[];
  gates: readonly GateDef[];
  pools: readonly PoolDef[];
  props: readonly PropDef[];
  turns?: readonly TurnDef[];
  lifts?: readonly LiftDef[];
  vents?: readonly VentDef[];
  winds?: readonly WindDef[];
  pans?: readonly PanDef[];
  fixtures: readonly FixtureDef[];
  clocks?: readonly ClockDef[];
  senses?: readonly SenseDef[];
  lines?: readonly LineDef[];
  hiding?: HidingDef;
  guise?: GuiseDef;
  besides?: readonly BesideDef[];
  /** Everybody who was inside when this happened remembers it for good, as a mark beside a quest (`tale:<region>:<quest>#<word>`): people outside may speak of it, and `been` happens when he comes in again. */
  leaves?: { on: string; mark: string };
  folk?: readonly FolkDef[];
  packs: readonly PackDef[];
  traps: readonly TrapDef[];
  bosses: readonly BossDef[];
  hazards: readonly HazardDef[];
  rules: readonly Rule[];
  /** Named places for scripts. */
  marks: Readonly<Record<string, { x: number; z: number; yaw?: number; tier?: string }>>;
  /** The first one is where one comes in. */
  checkpoints: readonly CheckpointDef[];
  loot: Readonly<Record<string, DungeonLoot>>;
}
