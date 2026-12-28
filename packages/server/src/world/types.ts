import type { MobAffix, NodeId, NodeState, QuestDef, SiegeBracket, SiegeOutcome, SiegeState, WireModifier } from '@frontier/shared';
import type { TownChange } from './settlements/types.ts';
import type { WarChange } from './war/types.ts';
import type { FrontChange, FrontSaved } from './frontline/types.ts';

/**
 * What the living world and its database have to agree on. The simulation never waits: every call
 * that writes returns at once, and the store keeps only the newest value of whatever is waiting.
 */

/** One siege campaign, from its declaration to the end of its aftermath. */
export interface SiegeRecord extends SiegeState {
  /** 'system', 'dm', 'admin' or 'dev'. */
  declaredBy: string;
  /** Game day of the declaration, and of the end. Ended without an outcome means called off. */
  startedDay: number;
  endedDay: number | null;
}
/** A quest the elder of the besieged town offers to everyone. Closed ones stay on record: their numbers are used up. */
export interface SiegeQuestRecord { def: QuestDef; source: 'system' | 'dm'; open: boolean }
/** What one character has done in one siege. Absolute values. */
export interface ContributionRecord {
  siegeId: string;
  characterId: string;
  /** Meter points this player pushed, those that a stage's ceiling swallowed included. */
  kills: number; quests: number; boss: number;
  /** The same work without the scaling by population. Decides the reward. */
  effort: number;
  /** The game day (whole number) of the last deed, and the effort of that day. On another day, `today` counts as 0. */
  day?: number; today?: number;
}
/** Besides what clients see: a boss outside of sieges, and extra patrols on a road. */
export type ModifierKind = WireModifier['kind'] | 'boss' | 'patrol';
export interface ModifierRecord { id: string; node: NodeId | null; kind: ModifierKind; payload: ModifierEffect; untilDay: number }
/** Everything but the label is optional: a modifier does only what it says. */
export interface ModifierEffect { label: string; nodeXpMult?: number; /** Of players, on ground the enemy holds. */ damageMult?: number; affix?: MobAffix; /** Shifts every loot roll toward the better end. */ rarityBonus?: number; /** Patrols: where they come from, and how many groups. */ from?: NodeId; strength?: number }

/** Earned while the character was away. What it is worth is worked out when it is claimed, by level and class. */
export interface RewardRecord { id: string; characterId: string; siegeId: string | null; payload: SiegeEarnings }
export interface SiegeEarnings { siegeId: string; node: NodeId; outcome: SiegeOutcome; bracket: SiegeBracket }

/** What happened in the world, for the dungeon master and for people who look back. */
export interface HistoryRecord {
  id: string;
  day: number;
  kind: 'siege_declared' | 'siege_stage' | 'siege_boss' | 'siege_resolved' | 'siege_over';
  node: NodeId;
  siegeId: string;
  text: string;
}

/** The map as it was when the server last ran. When saving, fields that are left out have not changed. */
export interface WorldSnapshot {
  /** Game clock, in days since the world began. Fractional. */
  day: number;
  /** Real milliseconds this world has been running, across restarts. Stands still while the server is down. */
  clockMs: number;
  nodes: readonly NodeState[];
  /** Real ms per game day as set at run time; null: as the server is configured. */
  dayMs?: number | null;
  /** Loading: every siege that has not ended, with all its quests and contributions. Saving: changed rows. */
  sieges?: readonly SiegeRecord[];
  siegeQuests?: readonly SiegeQuestRecord[];
  contributions?: readonly ContributionRecord[];
  /** Always the complete list. */
  modifiers?: readonly ModifierRecord[];
  /** New ones only, never loaded: rewards come back with their character. */
  rewards?: readonly RewardRecord[];
  history?: readonly HistoryRecord[];
  /** Loading only: they are saved by `WorldStore.saveTowns`. */
  settlements?: TownChange;
  /** The same for the holds of the Host: `WorldStore.saveWar`. */
  war?: WarChange;
  /** Second world only, loading only: its war. Null: it has never been saved. */
  front?: FrontSaved | null;
}

/** Things worth counting per node, for the dungeon master's view of the world. `detail` says which. */
export type CounterKind =
  /** Enemy rank. */
  | 'kills'
  /** Enemy id. */
  | 'boss_kills'
  | 'deaths'
  /** Quest kind. */
  | 'quest_accepts' | 'quest_completions'
  | 'razes'
  /** Enemy rank, elite and up: it went home after killing somebody who fought it. */
  | 'fights_lost'
  | 'siege_wins' | 'siege_losses';

export interface WorldStore {
  /** Once, before the first tick. Null means a brand-new world. */
  load(): Promise<WorldSnapshot | null>;
  /**
   * The clocks and every node that changed since the last call, as whole rows that nobody mutates
   * afterwards. `characters` are the ids of players whose changes of this tick belong with them
   * (a quest reward and the town's share of it): all of it is stored in one transaction. Called
   * inside the tick, before the saver looks at the players.
   */
  save(change: WorldSnapshot, characters?: readonly string[]): void;
  /** The same for settlements of the continent, which have a system of their own (world/settlements/run.ts). Whatever it is handed over with is one transaction. */
  saveTowns?(change: TownChange, characters?: readonly string[]): void;
  /** And for the holds and the war parties on the road. No character is part of it. */
  saveWar?(change: WarChange): void;
  /** The war of the second world. What is handed over with it is one transaction; `characters` as for `save`. */
  saveFront?(change: FrontChange, characters?: readonly string[]): void;
  /** Adds up. `node` is null for things that happened in the wilds. */
  count(kind: CounterKind, node: NodeId | null, detail?: string, by?: number): void;
}

/** The sandbox forgets everything. */
export const FORGETFUL_STORE: WorldStore = { load: () => Promise.resolve(null), save: () => {}, count: () => {} };

/** A quest in someone's log. The definition is kept with it, so it survives the original changing or ending. */
export interface QuestEntry {
  readonly def: QuestDef;
  readonly progress: number;
  /** ready = everything done, reward not collected yet. */
  readonly status: 'active' | 'ready';
}

/**
 * One character's quests. Like an inventory it is replaced, never mutated, and it belongs in the
 * same transaction as the items: a reward and the end of its quest are stored together or not at all.
 */
export interface QuestLogState {
  readonly active: readonly QuestEntry[];
  /** Quest id → world clock (`clockMs`) from which it is offered again. */
  readonly cooldowns: Readonly<Record<string, number>>;
}

export const EMPTY_QUESTS: QuestLogState = { active: [], cooldowns: {} };
