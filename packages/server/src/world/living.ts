import {
  NODES, NODE_IDS, RUIN_RECLAIM_XP, STRONGHOLD_NAMES, TIER_NAMES, TIER_XP, advanceAiFaction, initialNodeStates, populationScale, scatterColliders, tierCap, xpRate,
  type Collider, type NodeId, type NodeState, type NodeStates, type ServerMsg, type WireNode,
} from '@frontier/shared';
import { activePlayers } from '../sim/activity.ts';
import type { Zone } from '../sim/zone.ts';
import { tendRefuges } from './refuge.ts';
import { reshapeNode, shapeKey } from './reshape.ts';
import { tendAffixes } from './affixes.ts';
import { stepWar } from './siege.ts';
import { runArmies, settleArmies } from './siegeArmy.ts';
import { tendBosses } from './siegeBoss.ts';
import { createWar, takeWarChanges, type War } from './siegeState.ts';
import { damageOf, runSiegeNews } from './siegeWire.ts';
import { FORGETFUL_STORE, type WorldSnapshot, type WorldStore } from './types.ts';

/**
 * The living map: node state, the game clock, and everything that has to follow when they change.
 *
 * One rule keeps it honest: node state changes only inside `mutateNodes`, and only `settle` turns
 * the difference into walls, spawns, townsfolk, a broadcast and a save. Whatever caused the
 * change, all of them always describe the same map.
 */
export interface LivingWorld {
  zone: Zone;
  states: NodeStates;
  /** Fractional game days since the world began. */
  day: number;
  /** Real ms per game day, right now. */
  dayMs: number;
  /** The pace this server is configured for, and the one somebody has set at run time, which outlives a restart. */
  pace: { configured: number; set: number | null };
  /** Real ms this world has run, across restarts. */
  clockMs: number;
  store: WorldStore;
  /** A copy on which the dungeon master's plans are tried out. Nothing in it reaches the real zone (see dm/rehearsal.ts). */
  rehearsal: boolean;
  /** Sieges, their armies, and what they leave behind. */
  war: War;
  /** All zones of the server, for news and rewards that reach people elsewhere too. */
  zones(): Iterable<Zone>;
  /** What is currently BUILT per node; differs from `states` only between a change and `settle`. */
  shapes: Partial<Record<NodeId, string>>;
  colliders: Partial<Record<NodeId, readonly Collider[]>>;
  /** Townsfolk and objects standing in each node. */
  people: Partial<Record<NodeId, number[]>>;
  /** Until when a commander's death still counts toward breaking the stronghold. */
  commanderDownUntil: Partial<Record<NodeId, number>>;
  /** Goes up with every change of owner, tier, stronghold or ruin. */
  version: number;
  /** For every player, wherever they are. The gateway sends these ahead of the tick's snapshots. */
  announcements: ServerMsg[];
  /** Is there a sandbox to travel to? */
  travel: boolean;
  /** Is there a continent to go back to? */
  continent: boolean;
  /** Changed since the last save, and the players whose rewards belong with it. */
  dirty: Set<NodeId>;
  dirtyPlayers: Set<string>;
  saveSoon: boolean;
  /** What clients were last told, per node. */
  told: Map<NodeId, { json: string; wire: WireNode }>;
  tellSoon: boolean;
  /** Timers, on the zone's clock. */
  lastAt: number;
  tellAt: number;
  saveAt: number;
  driftAt: number;
  /** When players were last told that a node cannot grow. */
  cappedAt: Partial<Record<NodeId, number>>;
  /** States from before a dev scene changed them; `resetZone` puts them back. */
  beforeScene: Map<NodeId, NodeState>;
}

export interface LivingOptions {
  store?: WorldStore;
  snapshot?: WorldSnapshot | null;
  dayMs: number;
  travel: boolean;
  continent?: boolean;
  /** Defaults to the frontier alone. */
  zones?: () => Iterable<Zone>;
}

/** Growth and pressure creep; nobody needs to hear about it more often than this. */
const TELL_EVERY_MS = 1000;
const SAVE_EVERY_MS = 5000;
/** The AI faction drifts in steps of this length. */
const DRIFT_EVERY_MS = 1000;

export function createLiving(zone: Zone, o: LivingOptions): LivingWorld {
  const states = initialNodeStates();
  for (const row of o.snapshot?.nodes ?? []) states[row.id] = { ...row };
  const w: LivingWorld = {
    zone, states, rehearsal: false, war: createWar(o.snapshot), zones: o.zones ?? (() => [zone]), day: o.snapshot?.day ?? 0, dayMs: o.snapshot?.dayMs ?? o.dayMs, pace: { configured: o.dayMs, set: o.snapshot?.dayMs ?? null }, clockMs: o.snapshot?.clockMs ?? 0, store: o.store ?? FORGETFUL_STORE,
    shapes: {}, colliders: {}, people: {}, commanderDownUntil: {}, version: 1, announcements: [], travel: o.travel, continent: o.continent ?? false,
    dirty: new Set(), dirtyPlayers: new Set(), saveSoon: false, told: new Map(), tellSoon: false,
    lastAt: zone.now, tellAt: 0, saveAt: 0, driftAt: zone.now + DRIFT_EVERY_MS, cappedAt: {}, beforeScene: new Map(),
  };
  zone.living = w;
  // Same order as frontierColliders: first the wilds, then node by node. Clients end up with the same index.
  zone.collision.swap([], scatterColliders());
  for (const id of NODE_IDS) reshapeNode(w, id, true);
  settleArmies(w, true);
  // A new world is stored as a whole, once.
  if (!o.snapshot) { for (const id of NODE_IDS) w.dirty.add(id); w.saveSoon = true; }
  return w;
}

const same = (a: NodeState, b: NodeState): boolean => (Object.keys(a) as (keyof NodeState)[]).every((k) => a[k] === b[k]);

/** THE way to change node state. The consequences follow in `settle`, at the end of the tick at the latest. */
export function mutateNodes<T>(w: LivingWorld, change: (states: NodeStates) => T): T {
  const before = NODE_IDS.map((id) => ({ ...w.states[id] }));
  const result = change(w.states);
  for (const old of before) if (!same(old, w.states[old.id])) w.dirty.add(old.id);
  return result;
}

/** Make the world match its state: walls, spawns, townsfolk, safe zones, players in the way. */
export function settle(w: LivingWorld): NodeId[] {
  const changed = NODE_IDS.filter((id) => w.shapes[id] !== shapeKey(w.states[id]));
  if (changed.length === 0) return changed;
  for (const id of changed) reshapeNode(w, id);
  w.version++;
  w.tellSoon = true;
  w.saveSoon = true;
  return changed;
}

/** The players in `ids` got something this tick that belongs with the current node state. */
export function saveTogether(w: LivingWorld, characterId: string | null): void {
  if (characterId !== null) w.dirtyPlayers.add(characterId);
  w.saveSoon = true;
}

function save(w: LivingWorld): void {
  w.store.save({ day: w.day, clockMs: w.clockMs, dayMs: w.pace.set, nodes: [...w.dirty].map((id) => ({ ...w.states[id] })), ...takeWarChanges(w) }, [...w.dirtyPlayers]);
  w.dirty.clear();
  w.dirtyPlayers.clear();
  w.saveSoon = false;
  w.saveAt = w.zone.now + SAVE_EVERY_MS;
}

/** For a clean shutdown: hand over everything, changed or not. */
export function saveAll(w: LivingWorld): void {
  for (const id of NODE_IDS) w.dirty.add(id);
  save(w);
}

/** Zone system, right before positions are published: clocks, AI drift, consequences, news, saving. */
export function runLivingWorld(zone: Zone): void {
  const w = zone.living;
  if (!w) return;
  const dt = zone.now - w.lastAt;
  w.lastAt = zone.now;
  w.clockMs += dt;
  w.day += dt / w.dayMs;
  if (zone.now >= w.driftAt) {
    w.driftAt = zone.now + DRIFT_EVERY_MS;
    const days = DRIFT_EVERY_MS / w.dayMs;
    // At a very fast clock a second may be days long; see passDays.
    if (days > MAX_STEP_DAYS) passDays(w, days); else { driftFaction(w, days); stepWar(w, days); }
  }
  settle(w);
  settleArmies(w);
  tendRefuges(w);
  runArmies(w);
  tendBosses(zone);
  tendAffixes(zone);
  runSiegeNews(w);
  if (w.tellSoon || zone.now >= w.tellAt) tell(w);
  if (w.saveSoon || zone.now >= w.saveAt) save(w);
}

/** The enemy gathers strength, a little at a time, and slower while few are awake to answer. What it does with it is for others to decide. */
export function driftFaction(w: LivingWorld, days: number): void {
  const aggression = Math.min(1, populationScale(activePlayers(w.zone)));
  for (const id of mutateNodes(w, (states) => advanceAiFaction(states, days, aggression))) cry(w, `Scouts report the enemy is ready to dig in at ${NODES[id].name}.`);
}

/** The enemy has just built or enlarged a stronghold here. */
export function cryStronghold(w: LivingWorld, id: NodeId, grown: boolean): void {
  const s = w.states[id], what = `${article(STRONGHOLD_NAMES[s.stronghold])} ${STRONGHOLD_NAMES[s.stronghold]}`;
  cry(w, grown ? `The enemy stronghold at ${NODES[id].name} has grown into ${what}.` : `Ashen raiders have raised ${what} at ${NODES[id].name}!`);
}

/** Skip ahead in game time (dev). Playing time does not move: quest cooldowns are about real minutes. */
export function advanceDays(w: LivingWorld, days: number): void {
  const from = w.day;
  passDays(w, days, true);
  w.day = from + days;
  settleArmies(w);
  w.saveSoon = true;
  w.announcements.push(worldMessage(w, []));
}

/** Strongholds spread and sieges move on together, in steps of at most this length. */
const MAX_STEP_DAYS = 0.25;
/** So that a node that falls on day three spreads from day three on, and a siege goes through all its stages. */
function passDays(w: LivingWorld, days: number, moveClock = false): void {
  for (let left = days; left > 1e-9; left -= MAX_STEP_DAYS) {
    const step = Math.min(MAX_STEP_DAYS, left);
    if (moveClock) w.day += step;
    driftFaction(w, step);
    stepWar(w, step);
    settle(w);
  }
}

/** Change the speed of the game clock, for good: it is still that fast after a restart. Null: back to the configured pace. */
export function setClock(w: LivingWorld, dayMs: number | null): void {
  w.pace.set = dayMs;
  w.dayMs = dayMs ?? w.pace.configured;
  w.saveSoon = true;
  w.war.tell = 'now';
  w.announcements.push(worldMessage(w, []));
}

const article = (word: string): string => (/^[AEIOU]/.test(word) ? 'an' : 'a');

/** News for the whole server, for the chat log. Clients announce changes on the map themselves, from the `world` message. */
export function cry(w: LivingWorld, text: string): void {
  w.announcements.push({ t: 'chat', from: 'Town Crier', text, ch: 'crier' });
}

/** News that no map shows, so it has to be put on screen as well. */
export function proclaim(w: LivingWorld, text: string): void {
  w.announcements.push({ t: 'notice', text, kind: 'zone' });
  cry(w, text);
}

// ── What clients see ────────────────────────────────────────────────────────────

const round1 = (v: number): number => Math.round(v * 10) / 10;

export function wireNode(w: LivingWorld, id: NodeId): WireNode {
  const { states } = w, s = states[id], { cap, by } = tierCap(states, id);
  const need = s.owner === 'ai' || NODES[id].kind === 'heartland' ? 0 : s.ruined ? RUIN_RECLAIM_XP : s.tier >= 4 ? 0 : TIER_XP[s.tier]!;
  return {
    id, owner: s.owner, tier: s.tier, xp: Math.round(s.xp), need, stronghold: s.stronghold, growth: round1(s.strongholdGrowth), pressure: round1(s.pressure),
    ruined: s.ruined, cap, capBy: by, rate: Math.round(xpRate(states, id) * 100) / 100, damage: damageOf(w, id),
  };
}

const worldMessage = (w: LivingWorld, nodes: WireNode[], full = false): ServerMsg => ({ t: 'world', full, day: Math.round(w.day * 1e4) / 1e4, dayMs: w.dayMs, nodes });

/** For someone who has just arrived. */
export const wholeWorld = (w: LivingWorld): ServerMsg => worldMessage(w, NODE_IDS.map((id) => wireNode(w, id)), true);

/** Tell everyone about the nodes that look different from what they were last told. */
function tell(w: LivingWorld): void {
  w.tellAt = w.zone.now + TELL_EVERY_MS;
  w.tellSoon = false;
  const news: WireNode[] = [];
  for (const id of NODE_IDS) {
    // One node's tier decides what its neighbours may become, so all nine are looked at.
    const wire = wireNode(w, id), json = JSON.stringify(wire);
    if (w.told.get(id)?.json === json) continue;
    w.told.set(id, { json, wire });
    news.push(wire);
  }
  if (news.length > 0) w.announcements.push(worldMessage(w, news));
}

export const describeNode = (s: NodeState): string => {
  if (s.owner === 'ai') return STRONGHOLD_NAMES[s.stronghold];
  return s.ruined ? 'Ruins' : TIER_NAMES[s.tier];
};
