import type { Country, Deed, Seat, SettlementState, Stage, TaskProgress, TownLayout } from '@frontier/shared/settlements';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { SafeCircle } from '../../sim/safe.ts';
import type { Zone } from '../../sim/zone.ts';

/** What settlements and their database have to agree on. Everything is a whole row that nobody mutates afterwards. */
export interface DeedRecord extends Deed { town: string; characterId: string; name: string }
/** What one character has to do with settlements at all. */
export interface FolkRecord {
  characterId: string;
  home: string | null;
  tasks: readonly TaskProgress[];
  /** What was done from which board, and when (world clock). Old ones are forgotten. */
  done: Readonly<Record<string, number>>;
}
export interface TownChange { towns: readonly SettlementState[]; /** Ids of those that are no more. */ gone: readonly string[]; deeds: readonly DeedRecord[]; folk: readonly FolkRecord[]; /** When a town was last written down, ms: only said when it is read. */ written?: Readonly<Record<string, number>> }
export interface TownSnapshot extends Omit<TownChange, 'gone'> { clockMs: number }

/** One settlement while the server runs. */
export interface Town {
  s: SettlementState;
  /** By character id. */
  deeds: Map<string, DeedRecord>;
  /** What stands in the zone right now, and what it was made from. */
  layout: TownLayout | null;
  builtKey: string;
  /** The same for the people in it (see people.ts, folkKey). */
  folkKey: string;
  safe: SafeCircle | null;
  /** What everybody was last told. */
  told: string;
  /** How long nobody has been told again that it cannot grow. */
  heldAt: number;
  /** Runs while raiders are about. */
  raid: Raid | null;
  /** Its buildings have found their lots on the land as it is today (raise.ts). `written`: when it was saved, for a save that does not say where they lay. */
  fitted: boolean; written: number | undefined;
}
export interface Raid { until: number; /** Those that are still about. */ ids: Set<number>; path: readonly { x: number; z: number }[]; level: number; /** Per wave, and how many waves are still to come. */ size: number; left: number; nextAt: number; came: number; killed: number }

export interface Towns {
  zone: Zone;
  /** Everything there is, places where something could still begin included. */
  all: Map<string, Town>;
  folk: Map<string, FolkRecord>;
  /** Whose country is where. Null: somebody has grown, survey again. */
  country: Country | null;
  seats: Map<string, Seat>;
  /** World clock, ms: runs only while a server runs. */
  clockMs: number;
  /** The clock of the living world, if there is one, or null: then this one runs by itself. */
  clock: (() => number) | null;
  save: (change: TownChange, characters: readonly string[]) => void;
  /** A line for whoever runs the server. */
  log: (line: string) => void;
  /** News for everybody, wherever they are. */
  cry: (text: string) => void;
  /** Players of all zones: a steward who is away in the frontier is not absent. Null: only those here are known. */
  everybody: (() => Iterable<PlayerEntity>) | null;
  /** Who has been on which ground today, on foot. */
  trodden: { day: number; by: Map<string, Set<number>> };
  /** Raids come by themselves. Off until somebody wants them. */
  raids: boolean;
  dirty: Set<string>;
  gone: Set<string>;
  dirtyDeeds: Map<string, DeedRecord>;
  dirtyFolk: Set<string>;
  /** Characters whose change belongs in the same transaction. */
  linked: Set<string>;
  saveSoon: boolean;
  tellSoon: boolean;
  lastAt: number; stepAt: number; tellAt: number; saveAt: number; raidAt: number;
  /** Who is reading which book, and what they were last told of it: player id → town. */
  readers: Map<number, { town: string; board: number | null; told: string }>;
}
export const EMPTY_FOLK = (characterId: string): FolkRecord => ({ characterId, home: null, tasks: [], done: {} });
export type { Stage };
