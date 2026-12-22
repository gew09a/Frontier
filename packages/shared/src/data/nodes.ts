/** The living node graph: static layout plus the pure rules for growth, suppression and AI spread. */

export type NodeId =
  | 'cinder_throne'
  | 'ashen_ford' | 'broken_spire' | 'grimwatch'
  | 'stonewake' | 'highmoor' | 'millbrook' | 'amberfield' | 'dawnhold';

export type NodeKind = 'heartland' | 'frontier' | 'player';
export type NodeOwner = 'player' | 'ai' | 'neutral';
/** 0 Wilderness, 1 Village, 2 Town, 3 City, 4 Metropolis */
export type NodeTier = 0 | 1 | 2 | 3 | 4;
/** 0 none, 1 Outpost, 2 Keep, 3 Citadel */
export type StrongholdLevel = 0 | 1 | 2 | 3;

export const TIER_NAMES = ['Wilderness', 'Village', 'Town', 'City', 'Metropolis'] as const;
export const STRONGHOLD_NAMES = ['None', 'Outpost', 'Keep', 'Citadel'] as const;

export interface NodeDef {
  id: NodeId;
  name: string;
  kind: NodeKind;
  /** World position of the node centre. +z is the safe south, -z is the Heartland. */
  x: number; z: number;
  /** Buildable radius. Kills and objectives inside `influence` feed this node. */
  radius: number;
  influence: number;
  mobLevel: [number, number];
  start: { owner: NodeOwner; tier: NodeTier; stronghold: StrongholdLevel };
}

const n = (id: NodeId, name: string, kind: NodeKind, x: number, z: number, mobLevel: [number, number], owner: NodeOwner, tier: NodeTier, stronghold: StrongholdLevel = 0): NodeDef =>
  ({ id, name, kind, x, z, radius: kind === 'heartland' ? 42 : 32, influence: 62, mobLevel, start: { owner, tier, stronghold } });

export const NODES: Readonly<Record<NodeId, NodeDef>> = {
  dawnhold: n('dawnhold', 'Dawnhold', 'player', 0, 210, [1, 3], 'player', 1),
  millbrook: n('millbrook', 'Millbrook', 'player', -125, 135, [2, 5], 'player', 0),
  amberfield: n('amberfield', 'Amberfield', 'player', 125, 135, [2, 5], 'player', 0),
  stonewake: n('stonewake', 'Stonewake', 'player', -66, 18, [5, 9], 'player', 0),
  highmoor: n('highmoor', 'Highmoor', 'player', 72, 18, [5, 9], 'player', 0),
  ashen_ford: n('ashen_ford', 'Ashen Ford', 'frontier', -128, -118, [9, 13], 'neutral', 0),
  broken_spire: n('broken_spire', 'Broken Spire', 'frontier', 2, -112, [10, 14], 'ai', 0, 1),
  grimwatch: n('grimwatch', 'Grimwatch', 'frontier', 130, -118, [9, 13], 'neutral', 0),
  cinder_throne: n('cinder_throne', 'The Cinder Throne', 'heartland', 0, -245, [15, 20], 'ai', 0, 3),
};
export const NODE_IDS = Object.keys(NODES) as NodeId[];

export const NODE_EDGES: readonly (readonly [NodeId, NodeId])[] = [
  ['dawnhold', 'millbrook'], ['dawnhold', 'amberfield'],
  ['millbrook', 'stonewake'], ['amberfield', 'highmoor'],
  ['stonewake', 'highmoor'],
  ['stonewake', 'ashen_ford'], ['stonewake', 'broken_spire'],
  ['highmoor', 'broken_spire'], ['highmoor', 'grimwatch'],
  ['ashen_ford', 'broken_spire'], ['broken_spire', 'grimwatch'],
  ['ashen_ford', 'cinder_throne'], ['broken_spire', 'cinder_throne'], ['grimwatch', 'cinder_throne'],
];

/** Live state. Mirrors the `nodes` table one to one. */
export interface NodeState {
  id: NodeId;
  owner: NodeOwner;
  tier: NodeTier;
  xp: number;
  stronghold: StrongholdLevel;
  /** AI growth toward the next stronghold level, 0–100. */
  strongholdGrowth: number;
  /** AI forces massing against this node, 0–100. */
  pressure: number;
  /** Fell in a siege: needs reclamation before it can grow again. */
  ruined: boolean;
  /** v2 hook. Never read by v1 gameplay. */
  pvpEnabled: boolean;
}
export type NodeStates = Record<NodeId, NodeState>;

export function initialNodeStates(): NodeStates {
  return Object.fromEntries(NODE_IDS.map((id) => {
    const s = NODES[id].start;
    return [id, { id, owner: s.owner, tier: s.tier, xp: 0, stronghold: s.stronghold, strongholdGrowth: 0, pressure: 0, ruined: false, pvpEnabled: false } satisfies NodeState];
  })) as NodeStates;
}

const adjacency = new Map<NodeId, NodeId[]>(NODE_IDS.map((id) => [id, []]));
for (const [a, b] of NODE_EDGES) { adjacency.get(a)!.push(b); adjacency.get(b)!.push(a); }
export const neighbors = (id: NodeId): readonly NodeId[] => adjacency.get(id)!;

const hops = new Map<string, number>();
for (const from of NODE_IDS) {
  const seen = new Map<NodeId, number>([[from, 0]]);
  const queue: NodeId[] = [from];
  for (let cur = queue.shift(); cur; cur = queue.shift()) {
    for (const nb of neighbors(cur)) if (!seen.has(nb)) { seen.set(nb, seen.get(cur)! + 1); queue.push(nb); }
  }
  for (const [to, d] of seen) hops.set(`${from}|${to}`, d);
}
export const hopDistance = (a: NodeId, b: NodeId): number => hops.get(`${a}|${b}`)!;

/** XP to advance FROM this tier. */
export const TIER_XP: readonly number[] = [400, 1200, 3200, 8000, Infinity];

/** Radius of a settlement's safe ground by tier: enemies neither enter it nor attack into it. */
export const TOWN_RADIUS: readonly number[] = [0, 24, 28.5, 31.5, 32.5];
/**
 * How far that safe ground reaches while a siege has damaged the town (`townDamage`): with the town
 * on fire only its inner half, once the walls are breached only the place around the waystone.
 * There it ends: nobody is ever attacked where they come back to life.
 */
export const LAST_REFUGE_M = 9;
export function refugeRadius(tier: number, damage: 0 | 1 | 2 | 3): number {
  const whole = TOWN_RADIUS[tier]!;
  return damage === 3 ? Math.min(whole, LAST_REFUGE_M) : damage === 2 ? whole / 2 : whole;
}
/** Does this node shelter players? Outposts of tents do not. */
export const isRefuge = (s: Pick<NodeState, 'owner' | 'tier' | 'ruined'>): boolean => s.owner === 'player' && s.tier >= 1 && !s.ruined;

/** What one kill inside a node's influence is worth to the node, by enemy rank. */
export const KILL_NODE_XP = { normal: 4, elite: 10, champion: 40, boss: 200 } as const;
export const killNodeXp = (rank: keyof typeof KILL_NODE_XP, level: number): number => Math.round(KILL_NODE_XP[rank] * (1 + 0.06 * (level - 1)));
/** Breaking a stronghold level: for every settlement next door. Freeing the node: for the node itself. */
export const RAZE_NODE_XP = 80;
export const LIBERATE_NODE_XP = 100;

/** Minimum hop distance between two nodes that are both at `tier` or higher. */
export function minDistanceForTier(tier: number): number {
  return tier >= 4 ? 3 : tier === 3 ? 2 : 1;
}

/** Highest tier `id` may hold given every other node, and who is holding it down. */
export function tierCap(states: NodeStates, id: NodeId): { cap: NodeTier; by: NodeId | null } {
  if (NODES[id].kind === 'heartland') return { cap: 0, by: null };
  for (let t = 4; t >= 1; t--) {
    let blocker: NodeId | null = null;
    for (const other of NODE_IDS) {
      if (other === id) continue;
      // The pair is judged by the smaller of the two tiers: a City beside a Metropolis is two Cities too close.
      if (hopDistance(id, other) < minDistanceForTier(Math.min(t, states[other].tier))) { blocker = other; break; }
    }
    if (!blocker) {
      const blockedAbove = t < 4 ? firstBlocker(states, id, (t + 1) as NodeTier) : null;
      return { cap: t as NodeTier, by: blockedAbove };
    }
  }
  return { cap: 0, by: null };
}

function firstBlocker(states: NodeStates, id: NodeId, t: NodeTier): NodeId | null {
  for (const other of NODE_IDS) {
    if (other !== id && hopDistance(id, other) < minDistanceForTier(Math.min(t, states[other].tier))) return other;
  }
  return null;
}

/** Neighbour suppression: every strictly larger direct neighbour slows growth by 25% per tier of difference. */
export function xpRate(states: NodeStates, id: NodeId): number {
  const s = states[id];
  if (s.owner === 'ai' || NODES[id].kind === 'heartland') return 0;
  let rate = 1;
  for (const nb of neighbors(id)) rate *= Math.max(0.25, 1 - 0.25 * Math.max(0, states[nb].tier - s.tier));
  return Math.max(0.1, rate);
}

export interface NodeGrowth { gained: number; tierUp: boolean; ruinCleared: boolean; cappedBy: NodeId | null }

/** Mutates the node. XP parks at the threshold while capped, so growth resumes the moment the cap lifts. */
export function addNodeXp(states: NodeStates, id: NodeId, raw: number): NodeGrowth {
  const s = states[id];
  const gained = Math.max(0, raw) * xpRate(states, id);
  const out: NodeGrowth = { gained, tierUp: false, ruinCleared: false, cappedBy: null };
  if (gained <= 0) return out;
  s.xp += gained;
  if (s.ruined) {
    if (s.xp >= RUIN_RECLAIM_XP) { s.ruined = false; s.xp = 0; out.ruinCleared = true; }
    return out;
  }
  if (s.owner === 'neutral' && s.tier === 0 && s.xp >= TIER_XP[0]!) s.owner = 'player';
  const cap = tierCap(states, id);
  while (s.tier < 4 && s.xp >= TIER_XP[s.tier]!) {
    if (s.tier + 1 > cap.cap) { s.xp = TIER_XP[s.tier]!; out.cappedBy = cap.by; break; }
    s.xp -= TIER_XP[s.tier]!;
    s.tier = (s.tier + 1) as NodeTier;
    out.tierUp = true;
  }
  if (s.tier === 4) s.xp = 0;
  return out;
}

export const RUIN_RECLAIM_XP = 300;

/** Siege lost. Village or less becomes a ruined reclamation zone; otherwise drop one tier. */
export function degradeNode(states: NodeStates, id: NodeId): { from: NodeTier; to: NodeTier; ruined: boolean } {
  const s = states[id];
  const from = s.tier;
  if (NODES[id].kind === 'heartland') return { from, to: from, ruined: false };
  s.xp = 0;
  s.pressure = 0;
  if (from <= 1) { s.tier = 0; s.ruined = true; } else s.tier = (from - 1) as NodeTier;
  return { from, to: s.tier, ruined: s.ruined };
}

/** Players broke the stronghold. The Heartland shrugs it off: it can be raided, never razed. */
export function razeStronghold(states: NodeStates, id: NodeId): { ok: boolean; from: StrongholdLevel; to: StrongholdLevel; liberated: boolean } {
  const s = states[id];
  const from = s.stronghold;
  if (NODES[id].kind === 'heartland' || from === 0) return { ok: false, from, to: from, liberated: false };
  s.stronghold = (from - 1) as StrongholdLevel;
  s.strongholdGrowth = 0;
  s.pressure = 0;
  const liberated = s.stronghold === 0;
  if (liberated) { s.owner = 'neutral'; s.xp = 0; s.tier = 0; }
  return { ok: true, from, to: s.stronghold, liberated };
}

/** Can the AI plant or raise a stronghold here? Must touch AI ground, and never on the player side. */
export function canAiHold(states: NodeStates, id: NodeId): boolean {
  const def = NODES[id];
  if (def.kind !== 'frontier') return false;
  if (states[id].owner === 'player' && states[id].tier >= 1) return false;
  return states[id].owner === 'ai' || neighbors(id).some((nb) => states[nb].owner === 'ai');
}

export function raiseStronghold(states: NodeStates, id: NodeId): boolean {
  const s = states[id];
  if (!canAiHold(states, id) || s.stronghold >= 3) return false;
  s.owner = 'ai';
  s.tier = 0;
  s.xp = 0;
  s.stronghold = (s.stronghold + 1) as StrongholdLevel;
  s.strongholdGrowth = 0;
  s.pressure = 0;
  return true;
}

export const AI_TUNING = { growthPerDay: 9, pressurePerDayPerLevel: 4, decayPerDay: 5 } as const;

/**
 * Slow background drift between DM directives: the enemy gathers strength. It stops at 100, where a
 * node is ripe for a new or bigger stronghold. Building one takes a directive that a human approved,
 * so rejecting a proposal means something. `aggression` is the population scale.
 * Returns the nodes that became ripe just now, for the crier and the DM.
 */
export function advanceAiFaction(states: NodeStates, days: number, aggression = 1): NodeId[] {
  const ripe: NodeId[] = [];
  for (const id of NODE_IDS) {
    const s = states[id];
    if (NODES[id].kind === 'heartland') continue;
    if (s.owner === 'ai') {
      const before = s.strongholdGrowth;
      s.strongholdGrowth = s.stronghold >= 3 ? 0 : Math.min(100, before + AI_TUNING.growthPerDay * days * aggression);
      if (before < 100 && s.strongholdGrowth >= 100) ripe.push(id);
      continue;
    }
    const before = s.pressure;
    const push = neighbors(id).reduce((sum, nb) => sum + (states[nb].owner === 'ai' ? states[nb].stronghold : 0), 0);
    if (push > 0) s.pressure = Math.min(100, before + (push * AI_TUNING.pressurePerDayPerLevel * days * aggression) / (1 + s.tier));
    else s.pressure = Math.max(0, before - AI_TUNING.decayPerDay * days);
    if (before < 100 && s.pressure >= 100 && canAiHold(states, id)) ripe.push(id);
  }
  return ripe;
}

/** Nearest node whose influence covers this point, or null in the wilds. */
export function nodeAt(x: number, z: number): NodeId | null {
  let best: NodeId | null = null, bd = Infinity;
  for (const id of NODE_IDS) {
    const d = Math.hypot(NODES[id].x - x, NODES[id].z - z);
    if (d < NODES[id].influence && d < bd) { best = id; bd = d; }
  }
  return best;
}
