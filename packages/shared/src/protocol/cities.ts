import type { BuildingId } from '../settlements/buildings.ts';
import type { Track } from '../settlements/policies.ts';
import type { Stage } from '../settlements/stages.ts';
import type { TownTask } from '../settlements/tasks.ts';
import type { BuiltState, SettlementState, WorksState } from '../settlements/types.ts';
import type { Service } from '../vale/people.ts';

/** Settlements on the wire: what everybody knows of them, what stands in the book of one, and what one may ask for. */

/** Everything both sides need to put the same walls in the same places, and what the map says about it. */
export interface WireTown extends Pick<SettlementState, 'id' | 'origin' | 'x' | 'z' | 'yaw' | 'region' | 'name' | 'stage' | 'peak' | 'built' | 'policy' | 'keeps'> {
  /** Without the time that is left: it would change with every tick. */
  works: readonly Omit<WorksState, 'left' | 'whole'>[];
  /** Points since this stage began, and how many the next one takes. */
  have: number; need: number;
  steward: string | null;
  founder: string | null;
  /** The place that holds it down, and what it could become as long as it does. */
  capBy: string | null; cap: Stage;
  /** How much goes on there, 0 to 1. */
  life: number;
}
/** The book of one settlement, as the person who asks may read it. */
export interface TownBook {
  id: string;
  treasury: number; tax: number; income: number; upkeep: number; owed: number;
  built: readonly BuiltState[];
  /** With the milliseconds that are left right now. */
  works: readonly WorksState[];
  study: { track: Track; left: number; whole: number } | null;
  helpers: readonly string[];
  /** Newest first; `ago` in ms. */
  news: readonly { ago: number; text: string }[];
  hands: number; citizens: number; residents: number;
  /** What I have done here, what I am here, and whether it is my home. */
  standing: number; say: 'steward' | 'helper' | null; home: boolean;
  claim: { ok: boolean; cost: number; text: string };
  /** Those who have done most, and may be asked to help. */
  best: readonly { name: string; points: number }[];
  /** Days since the steward was last seen. */
  absent: number;
  /** What hangs on the board, only while standing in front of it. */
  board: readonly WireTask[] | null;
}
export interface WireTask { task: TownTask; have: number; state: 'open' | 'active' | 'ready' | 'again'; /** Seconds until it may be done again. */ wait?: number; /** With what the place adds. */ pay: number; xp: number }

/** What people in a settlement do besides what merchants do everywhere. */
export type TownService = Service | 'bless' | 'coach' | 'ship' | 'home' | 'book' | 'work';
export interface Fare { to: string; name: string; cost: number; /** Metres. */ far: number }

export type CivicAct =
  | { k: 'look'; id: string } | { k: 'shut' }
  | { k: 'found'; name: string }
  | { k: 'claim'; id: string } | { k: 'leave'; id: string } | { k: 'rename'; id: string; name: string }
  | { k: 'tax'; id: string; pct: number } | { k: 'give'; id: string; coins: number }
  | { k: 'build'; id: string; kind: BuildingId; lot?: string } | { k: 'mend'; id: string; kind: BuildingId } | { k: 'raze'; id: string; kind: BuildingId }
  | { k: 'study'; id: string; track: Track } | { k: 'forget'; id: string; track: Track }
  | { k: 'helper'; id: string; name: string; on: boolean }
  | { k: 'home'; id: string | null }
  | { k: 'task'; do: 'take' | 'drop' | 'hand'; task: string }
  | { k: 'bless' } | { k: 'ride'; to: string };

export type CivicClientMsg = { t: 'civic'; act: CivicAct };

export type CivicServerMsg =
  /** All settlements there are, when one comes to the continent; then those that changed. */
  | { t: 'towns'; full: boolean; towns: WireTown[]; gone?: string[] }
  /** Somebody in a settlement answers. `services`: what the buttons say. */
  | { t: 'townfolk'; npc: number; town: string; name: string; title: string; text: string; services: TownService[]; fares?: Fare[] }
  /** The book one is reading, whenever something in it changes. `page`: open it there. */
  | { t: 'townbook'; book: TownBook | null; page?: 'town' | 'work' }
  /** Everything I have taken off a board. */
  | { t: 'townwork'; log: WireTask[] };

/** About the settlement called `id`, or the one in whose country one stands, or else the nearest. `n`: a stage, points, copper, days. */
export type CivicDevCommand = { k: 'town'; do: 'found' | 'claim' | 'finish' | 'remove' | 'raid' | 'goto' | 'stage' | 'activity' | 'treasury' | 'days' | 'standing'; n?: number; id?: string };
