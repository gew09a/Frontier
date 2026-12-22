import { randomUUID } from 'node:crypto';
import {
  INVENTORY_SIZE, ITEM_BASES, MAX_ACTIVE_QUESTS, NODES, QUEST_COOLDOWN_MS, RANGE_TOLERANCE, rollItem, type InteractMeta, type NodeId, type QuestDef, type QuestOffer,
} from '@frontier/shared';
import { sendInventory } from '../sim/combat/loot.ts';
import { grantXp } from '../sim/combat/progression.ts';
import { edgeDistance } from '../sim/combat/rules.ts';
import type { NpcEntity, PlayerEntity } from '../sim/entities.ts';
import { emitAt, type Zone } from '../sim/zone.ts';
import { giveNodeXp } from './growth.ts';
import { saveTogether, type LivingWorld } from './living.ts';
import { dropCrate, findQuest, questsAt, replaceActive } from './questLog.ts';
import type { QuestEntry } from './types.ts';

/** Offering, accepting, giving up and rewarding quests. Every rule is checked here, whatever the client shows. */

export const INTERACT_RANGE = 4.5;
export const inReach = (p: PlayerEntity, e: NpcEntity): boolean => edgeDistance(p, e) <= INTERACT_RANGE + RANGE_TOLERANCE;

/** Refusals only. What went well the client sees in the quest log and tells in its own way. */
const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };

function offerStatus(w: LivingWorld, p: PlayerEntity, def: QuestDef): Omit<QuestOffer, 'def'> {
  const mine = findQuest(p, def.id);
  if (mine) return { status: mine.status };
  const until = p.quests.cooldowns[def.id] ?? 0;
  if (until > w.clockMs) return { status: 'cooldown', waitSec: Math.ceil((until - w.clockMs) / 1000) };
  if (p.level < def.minLevel) return { status: 'level' };
  return { status: p.quests.active.length >= MAX_ACTIVE_QUESTS ? 'full' : 'available' };
}

/** Finished work can be handed in where it was given; if that place has fallen, any elder will do. */
function takesTurnIn(w: LivingWorld, node: NodeId, def: QuestDef): boolean {
  return def.giver === node || w.states[def.giver].owner === 'ai';
}

export function offersAt(w: LivingWorld, p: PlayerEntity, node: NodeId): QuestOffer[] {
  const here = questsAt(w, node);
  // Quests taken here that the node no longer offers, but which can still be handed in.
  const old = p.quests.active.filter((q) => q.status === 'ready' && takesTurnIn(w, node, q.def) && !here.some((d) => d.id === q.def.id));
  return [...old.map((q): QuestOffer => ({ def: q.def, status: 'ready' })), ...here.map((def) => ({ def, ...offerStatus(w, p, def) }))];
}

export function sendOffers(w: LivingWorld, p: PlayerEntity, npc: NpcEntity): void {
  if (npc.node) p.outbox.push({ t: 'offers', npc: npc.id, node: npc.node, quests: offersAt(w, p, npc.node) });
}

/** The elder this player is standing next to. */
function elderInReach(zone: Zone, p: PlayerEntity): NpcEntity | null {
  for (const e of zone.npcs.values()) if (e.role === 'elder' && inReach(p, e)) return e;
  return null;
}

export function questAction(zone: Zone, p: PlayerEntity, action: 'accept' | 'abandon' | 'turnin', id: string): void {
  const w = zone.living;
  if (action === 'abandon') {
    if (!findQuest(p, id)) return;
    replaceActive(p, p.quests.active.filter((q) => q.def.id !== id));
    if (p.carrying === id) dropCrate(p);
    // Given up from the open dialog: it should show the offer again.
    const here = w ? elderInReach(zone, p) : null;
    if (w && here) sendOffers(w, p, here);
    return;
  }
  if (!w || p.state === 'dead') return;
  const elder = elderInReach(zone, p);
  if (!elder?.node) return refuse(p, 'There is no one here to talk to about that.');
  if (action === 'accept') accept(w, p, elder.node, id); else turnIn(w, p, elder.node, id);
  // The dialog is still open: show what is on offer now.
  sendOffers(w, p, elder);
}

const REFUSALS: Partial<Record<QuestOffer['status'], string>> = {
  active: 'You are already on that quest.', ready: 'You have already done that. Collect your reward first.', cooldown: 'Come back later for more of that work.',
  level: 'You are not experienced enough for that yet.', full: `You cannot follow more than ${MAX_ACTIVE_QUESTS} quests at once.`,
};

function accept(w: LivingWorld, p: PlayerEntity, node: NodeId, id: string): void {
  const def = questsAt(w, node).find((d) => d.id === id);
  if (!def) return refuse(p, 'That quest is not offered here.');
  const refusal = REFUSALS[offerStatus(w, p, def).status];
  if (refusal) return refuse(p, refusal);
  addQuest(p, def);
  w.store.count('quest_accepts', def.node, def.kind);
}

export function addQuest(p: PlayerEntity, def: QuestDef): void {
  replaceActive(p, [...p.quests.active, { def, progress: 0, status: 'active' }]);
}

function turnIn(w: LivingWorld, p: PlayerEntity, node: NodeId, id: string): void {
  const q = findQuest(p, id);
  if (!q || q.status !== 'ready') return refuse(p, 'That quest is not finished yet.');
  if (!takesTurnIn(w, node, q.def)) return refuse(p, `${NODES[q.def.giver].name} is waiting to hear about that.`);
  completeQuest(w, p, q);
}

/**
 * Pay out and close a quest. Character and town change in the same tick and are stored in one
 * transaction (`saveTogether`), so a crash can neither pay twice nor lose half of it.
 */
export function completeQuest(w: LivingWorld, p: PlayerEntity, q: QuestEntry): boolean {
  const { def } = q;
  // Checked first: a reward that does not fit would be gone for good.
  if (def.rewards.item && p.inv.bag.length >= INVENTORY_SIZE) { refuse(p, 'Your bag is full. Make room for the reward first.'); return false; }
  p.quests = {
    active: p.quests.active.filter((x) => x !== q),
    cooldowns: { ...Object.fromEntries(Object.entries(p.quests.cooldowns).filter(([, until]) => until > w.clockMs)), ...(def.siegeId ? {} : { [def.id]: Math.round(w.clockMs) + QUEST_COOLDOWN_MS }) },
  };
  if (def.rewards.item) giveReward(w.zone, p, def);
  grantXp(w.zone, p, def.rewards.xp, 'quest');
  giveNodeXp(w, def.node, def.rewards.nodeXp, p);
  w.store.count('quest_completions', def.node, def.kind);
  saveTogether(w, p.characterId);
  return true;
}

/** Always something the player's class can wear, about their own level, never plain white. */
function giveReward(zone: Zone, p: PlayerEntity, def: QuestDef): void {
  const bases = Object.values(ITEM_BASES).filter((b) => !b.classes || b.classes.includes(p.classId));
  const base = bases[Math.floor(zone.rng() * bases.length)]!;
  const ilvl = Math.max(1, Math.min(p.level + 2, NODES[def.node].mobLevel[1] + 1));
  const item = rollItem(base.id, ilvl, zone.rng() < 0.25 ? 'rare' : 'uncommon', zone.rng, randomUUID());
  p.inv = { ...p.inv, bag: [...p.inv.bag, item] };
  emitAt(zone, { e: 'loot', items: [item] }, p.move.x, p.move.z, p.id);
  sendInventory(p);
}

/** What an elder has for this player: something to hand in beats something to take beats work in progress. */
export function elderBusiness(w: LivingWorld, p: PlayerEntity, node: NodeId): InteractMeta['quest'] {
  let best: InteractMeta['quest'] = null;
  for (const { status } of offersAt(w, p, node)) {
    if (status === 'ready') return 'ready';
    if (status === 'available') best = 'available';
    else if (status === 'active') best ??= 'active';
  }
  return best;
}
