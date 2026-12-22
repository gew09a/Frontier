import { NODES, neighbors, type NodeId } from './nodes.ts';
import type { TaleDef } from './tales.ts';

/** Quests are data. Node quests always exist while their conditions hold; siege quests are rows created per siege. */

export type QuestObjective =
  /** Kill anything hostile (or a specific enemy) inside the quest node's influence. */
  | { t: 'kill'; enemy: string | null; count: number }
  /** Pick a crate up at `from`, carry it to `to`. Carrying is lost on death. */
  | { t: 'deliver'; from: NodeId; to: NodeId; count: number }
  /** Channel on objects (war banners, siege engines) near the quest node. */
  | { t: 'interact'; object: string; count: number };

export type QuestKind = 'cull' | 'supply' | 'reclaim' | 'raid' | 'siege_supply' | 'siege_sabotage' | 'siege_clear';

/** What elders ask for in the frontier. */
export interface NodeQuestDef {
  id: string;
  kind: QuestKind;
  name: string;
  text: string;
  /** Where it is offered and turned in. */
  giver: NodeId;
  /** Where its progress counts. */
  node: NodeId;
  objective: QuestObjective;
  minLevel: number;
  rewards: { xp: number; nodeXp: number; item: boolean };
  /** Set for quests that move a siege meter. */
  siegeId?: string;
}

/** Anything that can be in a quest log. `kind: 'tale'` tells the two apart. */
export type QuestDef = NodeQuestDef | TaleDef;
export const isTale = (q: QuestDef): q is TaleDef => q.kind === 'tale';

const xp = (level: number, weight: number) => Math.round((90 + 42 * level) * weight);

/** Standing quests for one node, given what the world currently looks like. */
export function nodeQuests(id: NodeId, state: { ruined: boolean; owner: string }): NodeQuestDef[] {
  const def = NODES[id];
  if (def.kind === 'heartland' || state.owner === 'ai') return [];
  const lvl = def.mobLevel[0];
  const out: NodeQuestDef[] = [];
  if (state.ruined) {
    out.push({ id: `reclaim:${id}`, kind: 'reclaim', name: `Reclaim ${def.name}`, text: `${def.name} lies in ruins. Drive the raiders out of the rubble so it can be rebuilt.`, giver: id, node: id, objective: { t: 'kill', enemy: null, count: 8 }, minLevel: 1, rewards: { xp: xp(lvl, 1.3), nodeXp: 120, item: true } });
    return out;
  }
  out.push({ id: `cull:${id}`, kind: 'cull', name: `Raiders near ${def.name}`, text: `Ash raiders are picking off travellers around ${def.name}. Thin them out.`, giver: id, node: id, objective: { t: 'kill', enemy: null, count: 6 }, minLevel: 1, rewards: { xp: xp(lvl, 1), nodeXp: 60, item: false } });
  const dest = neighbors(id).find((nb) => NODES[nb].kind === 'player');
  if (dest) out.push({ id: `supply:${id}`, kind: 'supply', name: `Supplies for ${NODES[dest].name}`, text: `Carry a crate from ${def.name} to the storehouse in ${NODES[dest].name}. Keep it off the ground.`, giver: id, node: dest, objective: { t: 'deliver', from: id, to: dest, count: 1 }, minLevel: 1, rewards: { xp: xp(lvl, 0.9), nodeXp: 70, item: false } });
  const front = neighbors(id).find((nb) => NODES[nb].kind === 'frontier');
  if (front) out.push({ id: `raid:${id}`, kind: 'raid', name: `Strike at ${NODES[front].name}`, text: `Hit the enemy camps at ${NODES[front].name} before they hit us.`, giver: id, node: front, objective: { t: 'kill', enemy: null, count: 8 }, minLevel: 5, rewards: { xp: xp(NODES[front].mobLevel[0], 1.2), nodeXp: 100, item: true } });
  return out;
}

export function siegeQuest(siegeId: string, seq: number, template: 'supply' | 'sabotage' | 'clear', node: NodeId, custom?: { title: string; flavor: string }): NodeQuestDef {
  const def = NODES[node];
  const lvl = def.mobLevel[1];
  const base = { id: `${siegeId}:q${seq}`, giver: node, node, minLevel: 1, siegeId, rewards: { xp: xp(lvl, 1.2), nodeXp: 40, item: false } };
  const from = neighbors(node).find((nb) => NODES[nb].kind === 'player') ?? node;
  switch (template) {
    case 'supply': return { ...base, kind: 'siege_supply', name: custom?.title ?? `Relief for ${def.name}`, text: custom?.flavor ?? `The storehouses of ${def.name} are running dry. Bring crates in from ${NODES[from].name}.`, objective: { t: 'deliver', from, to: node, count: 1 } };
    case 'sabotage': return { ...base, kind: 'siege_sabotage', name: custom?.title ?? 'Break Their Engines', text: custom?.flavor ?? `Siege engines are ranged on the walls of ${def.name}. Burn them.`, objective: { t: 'interact', object: 'siege_engine', count: 2 } };
    case 'clear': return { ...base, kind: 'siege_clear', name: custom?.title ?? 'Clear the War Camps', text: custom?.flavor ?? `War camps ring ${def.name}. Every one you break buys the town an hour.`, objective: { t: 'kill', enemy: null, count: 8 } };
  }
}

export const SIEGE_KIND_TO_CONTRIBUTION = { siege_supply: 'supply', siege_sabotage: 'sabotage', siege_clear: 'clear' } as const;
/** Quests of the frontier at once. Tales are counted separately. */
export const MAX_ACTIVE_QUESTS = 5;
export const MAX_ACTIVE_TALES = 12;

/** Supply runs slow the carrier down. */
export const CARRY_SPEED = 0.85;
/** A finished node quest is offered again after this long. */
export const QUEST_COOLDOWN_MS = 5 * 60_000;
