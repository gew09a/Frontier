import { randomUUID } from 'node:crypto';
import {
  COUNTER_OFFENSIVE, NODES, STAGES, STRONGHOLD_NAMES, canBeBesieged, contribute, createSiege, decideSiege, degradeNode, razeStronghold, siegeSource, stepSiege,
  type ContributionKind, type NodeId, type QuestDef, type SiegeEvent, type SiegeOutcome,
} from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import { cry, describeNode, mutateNodes, settle, type LivingWorld } from './living.ts';
import { addModifier, expireModifiers } from './modifiers.ts';
import { settleArmies } from './siegeArmy.ts';
import { TEMPLATES, closeQuests, dropStaleQuests, offerSiegeQuest, renewQuest } from './siegeQuests.ts';
import { rewardDefenders } from './siegeRewards.ts';
import { contributionOf, credit, defenders, isRunning, newSiege, siegeAt, siegeById, tiredness, type Siege } from './siegeState.ts';
import type { HistoryRecord } from './types.ts';

/**
 * The siege director. The rules are in shared/data/siege.ts; here they meet the world. Whatever
 * happens to a siege (time, a kill, a finished errand, an admin) comes back from the rules as
 * events, and `react` is the only place that gives those events consequences.
 */
export type SiegeResult = { ok: true; id: string } | { ok: false; reason: string };
const no = (reason: string): SiegeResult => ({ ok: false, reason });

/** More would thin out the defenders and leave no quiet corner. */
export const MAX_SIEGES = 2;

/** `from`: where the army comes from; by default the strongest stronghold within reach. */
export function declareSiege(w: LivingWorld, node: NodeId, intensity: 1 | 2 | 3, declaredBy: string, from: NodeId | null = siegeSource(w.states, node)): SiegeResult {
  const { name } = NODES[node];
  if (!canBeBesieged(w.states, node)) return no(`${name} is not a standing player settlement.`);
  if (siegeAt(w, node)) return no(`${name} already has a siege, or has not recovered from the last one.`);
  if (w.war.sieges.filter(isRunning).length >= MAX_SIEGES) return no(`There are already ${MAX_SIEGES} sieges.`);
  if (!from || from === node || w.states[from].owner !== 'ai') return no(`There is no enemy stronghold close enough to march on ${name}.`);
  const s = newSiege({ ...createSiege(`siege_${randomUUID().slice(0, 8)}`, node, from, intensity), declaredBy, startedDay: w.day, endedDay: null });
  w.war.sieges.push(s);
  for (const t of TEMPLATES) offerSiegeQuest(w, s, t);
  tell(w, s, 'siege_declared', `An Ashen host gathers at ${NODES[from].name} and marches on ${name}. The siege has begun!`);
  settleArmies(w);
  return { ok: true, id: s.record.id };
}

/** Move a siege along by hand. The day first: every stage up to it really happens. Then the meter. */
export function setSiege(w: LivingWorld, id: string, { meter, day }: { meter?: number; day?: number }): SiegeResult {
  const s = siegeById(w, id);
  if (!s || !isRunning(s)) return no('There is no such siege, or it is already decided.');
  const r = s.record, before = r.meter;
  if (day !== undefined && day < r.days) {
    // Back in time: the boss, too, is yet to come.
    Object.assign(r, { days: day, stage: 'buildup', bossSpawned: false, bossKilled: false });
    react(w, s, stepSiege(r, 1e-6, 0));
  } else if (day !== undefined) react(w, s, stepSiege(r, day - r.days, 0));
  // Skipping time is not the enemy's doing, so by itself it costs nothing.
  if (isRunning(s)) r.meter = Math.max(-99.9, Math.min(99.9, meter ?? before));
  changed(w);
  settleArmies(w);
  return { ok: true, id };
}

export function endSiege(w: LivingWorld, id: string, outcome: SiegeOutcome): SiegeResult {
  const s = siegeById(w, id);
  if (!s || !isRunning(s)) return no('There is no such siege, or it is already decided.');
  react(w, s, decideSiege(s.record, outcome));
  settle(w);
  settleArmies(w);
  return { ok: true, id };
}

/** More soldiers and more pressure. */
export function escalateSiege(w: LivingWorld, id: string): SiegeResult {
  const s = siegeById(w, id);
  if (!s || !isRunning(s)) return no('There is no such siege, or it is already decided.');
  if (s.record.intensity === 3) return no('This siege is already as fierce as they get.');
  s.record.intensity = (s.record.intensity + 1) as 2 | 3;
  tell(w, s, 'siege_stage', `The enemy throws fresh troops at ${NODES[s.record.nodeId].name}. The siege grows fiercer.`);
  settleArmies(w);
  return { ok: true, id };
}

/** Over without an outcome: nobody won, nobody lost, nothing is paid. */
export function callOffSiege(w: LivingWorld, s: Siege): void {
  finish(w, s, `The siege of ${NODES[s.record.nodeId].name} has been called off.`);
  settleArmies(w);
}

/** Zone clock or a jump in time. `days` should be small (a quarter at most), so that both sides of the map move together. */
export function stepWar(w: LivingWorld, days: number): void {
  for (const s of [...w.war.sieges]) {
    // The town is gone for another reason. There is nothing left to fight over.
    if (isRunning(s) && !canBeBesieged(w.states, s.record.nodeId)) { callOffSiege(w, s); continue; }
    noticeCutOff(w, s);
    react(w, s, stepSiege(s.record, days, defenders(w)));
    w.war.tell ??= 'soon';
  }
  expireModifiers(w);
}

/** Somebody took the stronghold behind the army. Whatever is built there later, these soldiers see nothing of it. */
function noticeCutOff(w: LivingWorld, s: Siege): void {
  const { nodeId, fromNodeId, cutOff } = s.record;
  if (cutOff || !isRunning(s) || w.states[fromNodeId].owner === 'ai') return;
  s.record.cutOff = true;
  const text = `${NODES[fromNodeId].name} is lost to the enemy, and the army before ${NODES[nodeId].name} with it: their supply is cut!`;
  w.announcements.push({ t: 'notice', text, kind: 'siege' });
  tell(w, s, 'siege_stage', text);
}

/** Defenders did something that counts. */
export function pushSiege(w: LivingWorld, s: Siege, kind: ContributionKind, by: readonly PlayerEntity[]): void {
  if (!isRunning(s) || by.length === 0) return;
  const before = s.record.pushed, { events } = contribute(s.record, kind, defenders(w), tiredness(w, s, kind, by));
  credit(w, s, kind, s.record.pushed - before, by);
  w.war.tell ??= 'soon';
  if (kind === 'boss') {
    w.saveSoon = true;
    tell(w, s, 'siege_boss', `Morghul, the Siegebreaker, has fallen before the gates of ${NODES[s.record.nodeId].name}!`);
  }
  react(w, s, events);
}

/** Someone handed in a siege quest. */
export function onSiegeQuestDone(w: LivingWorld, p: PlayerEntity, def: QuestDef): void {
  const s = siegeById(w, def.siegeId), kind = contributionOf(def);
  if (!s || !kind || !isRunning(s)) return;
  renewQuest(w, s, def);
  pushSiege(w, s, kind, [p]);
}

function react(w: LivingWorld, s: Siege, events: readonly SiegeEvent[]): void {
  const { nodeId, fromNodeId } = s.record, { name } = NODES[nodeId], from = NODES[fromNodeId].name;
  for (const e of events) {
    switch (e.k) {
      case 'stage':
        if (e.stage === 'skirmish') tell(w, s, 'siege_stage', `Skirmishers from ${from} are on the road to ${name}.`);
        else if (e.stage === 'assault') tell(w, s, 'siege_stage', `The assault on ${name} has begun. Every hand to the walls!`);
        else if (e.stage === 'climax') tell(w, s, 'siege_stage', `${STAGES.climax.label}: the enemy throws everything it has at ${name}.`);
        break;
      case 'boss': tell(w, s, 'siege_boss', `Morghul, the Siegebreaker, stands before the gates of ${name}!`); break;
      case 'resolved': applyOutcome(w, s, e.outcome); break;
      case 'over': finish(w, s, `Quiet returns to ${name}.`); break;
    }
    changed(w);
  }
}

/** THE place where a siege changes the world. Characters are only ever given something here, never robbed. */
function applyOutcome(w: LivingWorld, s: Siege, outcome: SiegeOutcome): void {
  const { nodeId, fromNodeId } = s.record, { name } = NODES[nodeId];
  closeQuests(w, s);
  for (const zone of w.zones()) for (const p of zone.players.values()) dropStaleQuests(w, p);
  if (outcome === 'stalemate') {
    // Nobody was there, so nobody won: no walls fall on either side, and nothing is paid.
    return tell(w, s, 'siege_resolved', `Hardly a sword was raised for ${name}, and yet it stands: the Ashen host has grown tired of waiting and goes home.`);
  }
  if (outcome === 'defeat') {
    const d = mutateNodes(w, (states) => degradeNode(states, nodeId));
    tell(w, s, 'siege_resolved', d.ruined ? `${name} has fallen. Only ruins are left, but they can be reclaimed.` : `The walls of ${name} have been breached. It is a mere ${describeNode(w.states[nodeId])} now.`);
    w.store.count('siege_losses', nodeId);
  } else {
    // An army that was cut off has nothing behind it that could still fall.
    const r = s.record.cutOff || w.states[fromNodeId].owner !== 'ai' ? null : mutateNodes(w, (states) => razeStronghold(states, fromNodeId)), from = NODES[fromNodeId].name;
    const price = !r?.ok ? '' : r.liberated ? ` ${from} has been abandoned by the enemy.` : ` The stronghold at ${from} has shrunk to an ${STRONGHOLD_NAMES[r.to]}.`.replace('an Keep', 'a Keep');
    tell(w, s, 'siege_resolved', `${name} stands! The siege is broken.${price} Now strike back!`);
    addModifier(w, {
      id: `counter_${s.record.id}`, node: null, kind: 'counter_offensive', untilDay: w.day + COUNTER_OFFENSIVE.days,
      payload: { label: 'Counter-Offensive', nodeXpMult: COUNTER_OFFENSIVE.nodeXpMult, damageMult: COUNTER_OFFENSIVE.damageMult },
    });
    w.store.count('siege_wins', nodeId);
  }
  rewardDefenders(w, s);
}

function finish(w: LivingWorld, s: Siege, text: string): void {
  s.record.endedDay = w.day;
  closeQuests(w, s);
  w.war.sieges = w.war.sieges.filter((o) => o !== s);
  w.war.unsaved.ended.push(s.record);
  if (w.war.scene === s.record.id) w.war.scene = null;
  for (const zone of w.zones()) for (const p of zone.players.values()) dropStaleQuests(w, p);
  tell(w, s, 'siege_over', text);
}

/** For the town crier, for the record, and for everyone's war bar. */
function tell(w: LivingWorld, s: Siege, kind: HistoryRecord['kind'], text: string): void {
  cry(w, text);
  w.war.unsaved.history.push({ id: randomUUID(), day: w.day, kind, node: s.record.nodeId, siegeId: s.record.id, text });
  changed(w);
}

function changed(w: LivingWorld): void {
  w.war.tell = 'now';
  w.tellSoon = true;
  w.saveSoon = true;
}

