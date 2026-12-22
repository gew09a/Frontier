import { CONTRIBUTION, SIEGE_KIND_TO_CONTRIBUTION, type ContributionKind, type NodeId, type QuestDef, type WireModifier, type WireSiege } from '@frontier/shared';
import { activePlayers } from '../sim/activity.ts';
import type { PlayerEntity } from '../sim/entities.ts';
import type { LivingWorld } from './living.ts';
import type { ContributionRecord, HistoryRecord, ModifierRecord, RewardRecord, SiegeQuestRecord, SiegeRecord, WorldSnapshot } from './types.ts';

/** The running sieges as the simulation holds them, and what of them is not stored yet. */

/** Something of the army that stands there and is not an enemy. Entities come and go, the place stays. */
export interface Prop {
  key: string;
  role: 'siege_engine' | 'war_standard' | 'war_tent' | 'ember_brazier';
  x: number; z: number; yaw: number;
  /** Spawn group it belongs to. */
  camp: number;
  entityId: number | null;
  /** Destroyed: the wreck disappears at the first time, a new one stands at the second. */
  gone: { wreckUntil: number; backAt: number } | null;
  /** Standards: somebody has been at this camp since it was pitched. */
  manned: boolean;
}

export interface Siege {
  /** Mutated in place; the store gets copies. */
  record: SiegeRecord;
  quests: SiegeQuestRecord[];
  /** By character id. Characters without one (sandbox servers) are listed as "~entity" and never stored. */
  tally: Map<string, ContributionRecord>;
  /** What of the army is built; differs from what the record asks for only until `settleWar`. */
  armyKey: string;
  props: Prop[];
  thinkAt: number;
  nextWaveAt: number;
  /** Last time a player was near enough to meet a reinforcement. */
  attendedAt: number;
}

export interface War {
  sieges: Siege[];
  /** Sieges whose army stands in the world, by id. Differs from `sieges` only until `settleArmies`. */
  camped: Map<string, Siege>;
  /** For which modifiers, and for which node with which guests, the spawn lists were last made. */
  guests: { of: readonly ModifierRecord[] | null; keys: Partial<Record<NodeId, string>> };
  modifiers: ModifierRecord[];
  unsaved: { ended: SiegeRecord[]; quests: Set<SiegeQuestRecord>; tally: Set<ContributionRecord>; modifiers: boolean; rewards: RewardRecord[]; history: HistoryRecord[] };
  /** Something every client should know at once (`now`) or with the next beat (`soon`). */
  tell: 'now' | 'soon' | null;
  tellAt: number;
  told: string;
  /** The last message, as it is for someone who has not done anything. */
  shared: { sieges: WireSiege[]; modifiers: WireModifier[] };
  /** This tick every client gets a `sieges` message. The gateway asks for it per player and resets this. */
  fresh: boolean;
  /** Declared by a dev scene, so that resetZone can call it off. */
  scene: string | null;
}

const PEACE: War['shared'] = { sieges: [], modifiers: [] };

export function createWar(snapshot: WorldSnapshot | null | undefined): War {
  return {
    sieges: (snapshot?.sieges ?? []).map((r) => ({
      ...newSiege({ ...r }),
      quests: (snapshot?.siegeQuests ?? []).filter((q) => q.def.siegeId === r.id),
      tally: new Map((snapshot?.contributions ?? []).filter((c) => c.siegeId === r.id).map((c) => [c.characterId, { ...c }])),
    })),
    camped: new Map(), guests: { of: null, keys: {} },
    modifiers: [...(snapshot?.modifiers ?? [])],
    unsaved: { ended: [], quests: new Set(), tally: new Set(), modifiers: false, rewards: [], history: [] },
    // Peace is no news: everyone hears of it on arrival.
    tell: 'now', tellAt: 0, told: JSON.stringify(PEACE), shared: PEACE, fresh: false, scene: null,
  };
}

export const newSiege = (record: SiegeRecord): Siege => ({
  record, quests: [], tally: new Map(), armyKey: '', props: [], thinkAt: 0, nextWaveAt: 0, attendedAt: 0,
});

export const isRunning = (s: Siege): boolean => s.record.stage !== 'aftermath';
/** The siege of this node, its aftermath included. */
export const siegeAt = (w: LivingWorld, node: NodeId): Siege | undefined => w.war.sieges.find((s) => s.record.nodeId === node);
export const siegeById = (w: LivingWorld, id: string | undefined): Siege | undefined => (id === undefined ? undefined : w.war.sieges.find((s) => s.record.id === id));

/** How many people the rules reckon with: everyone who is out in the frontier and awake. */
export const defenders = (w: LivingWorld): number => activePlayers(w.zone);

export const NAMELESS = '~';
const tallyKey = (p: PlayerEntity): string => p.characterId ?? `${NAMELESS}${p.id}`;

/** Write a push of the meter to the names of those who did it. */
export function credit(w: LivingWorld, s: Siege, kind: ContributionKind, gained: number, by: readonly PlayerEntity[]): void {
  const column = kind === 'boss' ? 'boss' : kind === 'kill' || kind === 'elite' || kind === 'champion' ? 'kills' : 'quests';
  for (const p of by) {
    const id = tallyKey(p);
    let c = s.tally.get(id);
    if (!c) s.tally.set(id, c = { siegeId: s.record.id, characterId: id, kills: 0, quests: 0, boss: 0, effort: 0 });
    c[column] += gained / by.length;
    c.effort += CONTRIBUTION[kind];
    if (!id.startsWith(NAMELESS)) w.war.unsaved.tally.add(c);
  }
}

export const contributionOf = (def: QuestDef): ContributionKind | null => (def.siegeId && Object.hasOwn(SIEGE_KIND_TO_CONTRIBUTION, def.kind) ? SIEGE_KIND_TO_CONTRIBUTION[def.kind as keyof typeof SIEGE_KIND_TO_CONTRIBUTION] : null);

export const pushedBy = (s: Siege, p: PlayerEntity): number => { const c = s.tally.get(tallyKey(p)); return c ? c.kills + c.quests + c.boss : 0; };

/** Everything about the war that has to be stored with the next save, as copies. */
export function takeWarChanges(w: LivingWorld): Partial<WorldSnapshot> {
  const { sieges, modifiers, unsaved: u } = w.war, out: Partial<WorldSnapshot> = {};
  const rows = [...u.ended, ...sieges.map((s) => s.record)];
  if (rows.length > 0) out.sieges = rows.map((r) => ({ ...r }));
  if (u.quests.size > 0) out.siegeQuests = [...u.quests].map((q) => ({ ...q }));
  if (u.tally.size > 0) out.contributions = [...u.tally].map((c) => ({ ...c }));
  if (u.modifiers) out.modifiers = [...modifiers];
  if (u.rewards.length > 0) out.rewards = u.rewards;
  if (u.history.length > 0) out.history = u.history;
  w.war.unsaved = { ended: [], quests: new Set(), tally: new Set(), modifiers: false, rewards: [], history: [] };
  return out;
}
