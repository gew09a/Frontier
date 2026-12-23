import type { EnemyId, HoldDef, HoldId, HoldState, HostLayout } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';

/** What the war and its database have to agree on. Whole rows that nobody mutates afterwards. */
export interface HoldRecord extends HoldState {
  id: HoldId;
  /** World clock at which the Host sets out to take it back; null: nobody has thought of it, or it is theirs. */
  backAt: number | null;
  /** How often it has come for it in vain since. */
  tries: number;
}
/** A war party between two holds: where it is, and how many are left. */
export interface MarchRecord { id: string; from: HoldId; to: HoldId; /** Metres it has gone. */ s: number; strength: number; men: readonly EnemyId[] }
export interface WarChange { holds: readonly HoldRecord[]; /** Always all of them; undefined: as they were. */ marches?: readonly MarchRecord[] }
export interface WarSnapshot { holds: readonly HoldRecord[]; marches: readonly MarchRecord[]; clockMs: number }

/** One hold while the server runs. */
export interface Hold {
  def: HoldDef;
  s: HoldState;
  backAt: number | null; tries: number;
  /** World clock of the last step in strength. */
  grewAt: number;
  /** What stands in the zone right now, and what it was made from. */
  layout: HostLayout | null; built: string;
  /** Its captain is down until then (zone time). */
  downUntil: number;
  /** Zone time of the last blow struck for it. */
  foughtAt: number;
  /** Who has fought for it lately, by entity id: they get something for it. */
  hands: Map<number, { kills: number; at: number }>;
  /** Who put the fire out, as far as anybody remembers: they are spoken to differently there. */
  by: readonly string[];
  /** What everybody was last told. */
  told: string;
}
export interface Way { pts: readonly { x: number; z: number }[]; /** Metres from the beginning to each point. */ cum: readonly number[]; length: number }

/** Somebody on the road: a number while nobody is near, soldiers when somebody is. */
export interface Column {
  id: string;
  kind: 'patrol' | 'wagon' | 'party';
  way: Way;
  /** Between these two. */
  from: HoldId; to: HoldId;
  s: number; dir: 1 | -1;
  /** Index of the point of the way just behind it: so that nobody has to search. */
  i: number;
  x: number; z: number;
  men: EnemyId[];
  /** Zone time until which they stand about at an end. */
  restUntil: number;
  /** World clock until which there is nobody: they have been beaten, and others have to be found first. */
  goneUntil: number;
  /** While somebody is near: the soldiers, and the wagon between them. */
  real: { ids: Set<number>; cart: number | null; /** How far along the wagon is. */ cartS: number; since: number } | null;
  party: { to: Hold; strength: number; /** Seconds they have held the ground they came for. */ stormed: number; /** Zone time at which they came within sight of it. */ warned: number | null } | null;
}

export interface War {
  zone: Zone;
  holds: Map<HoldId, Hold>;
  columns: Column[];
  /** Entity id of a soldier → who he marches with. */
  soldiers: Map<number, Column>;
  clockMs: number;
  /** The clock of the living world, if there is one. */
  clock: (() => number) | null;
  save: (change: WarChange) => void;
  /** News for everybody, wherever they are. */
  cry: (text: string) => void;
  everybody: (() => Iterable<PlayerEntity>) | null;
  dirty: Set<HoldId>;
  /** Those clients may not know the latest of. */
  news: Set<HoldId>;
  marchesDirty: boolean;
  saveSoon: boolean; tellSoon: boolean;
  lastAt: number; stepAt: number; saveAt: number; toldMarches: string;
  /** What parties have taken since the last look: the owner changes when everybody has acted. */
  taken: { hold: HoldId; strength: number }[];
  /** Soldiers without orders, until nobody sees them go. */
  stragglers: Set<number>;
  /** Wagons without anybody to pull them. */
  carts: { npc: number; until: number }[];
  /** Who is about to be thanked, by whom, and when. */
  thanks: { to: number; hold: HoldId; at: number }[];
  /** Prisoners who have been let out and are on their way. */
  walkers: Walker[];
}
export interface Walker { npc: number; path: readonly { x: number; z: number }[]; next: number; pace: number }
/** What somebody or something in a hold is there for (NpcEntity.hold). */
export interface HoldRole { hold: HoldId; job: 'fire' | 'cage' | 'stores' | 'chest' | 'prisoner' | 'worker' | 'guard' | 'warden' | 'merchant' | 'cart' }
