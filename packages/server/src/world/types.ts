import type { NodeId, NodeState, QuestDef } from '@frontier/shared';

/**
 * What the living world and its database have to agree on. The simulation never waits: every call
 * that writes returns at once, and the store keeps only the newest value of whatever is waiting.
 */

/** The map as it was when the server last ran. */
export interface WorldSnapshot {
  /** Game clock, in days since the world began. Fractional. */
  day: number;
  /** Real milliseconds this world has been running, across restarts. Stands still while the server is down. */
  clockMs: number;
  nodes: readonly NodeState[];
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
  | 'razes';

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
