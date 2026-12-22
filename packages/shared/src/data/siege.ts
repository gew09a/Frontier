/** Siege campaigns: a week-long tug of war. Pure rules; the server feeds in elapsed game days. */
import type { Rarity } from './items.ts';
import { NODES, NODE_IDS, hopDistance, isRefuge, type NodeId, type NodeStates } from './nodes.ts';

export type SiegeStage = 'buildup' | 'skirmish' | 'assault' | 'climax' | 'aftermath';
/** stalemate: the week ran out and hardly anyone fought. The army goes home; nobody gains or loses anything. */
export type SiegeOutcome = 'victory' | 'defeat' | 'stalemate';

export interface SiegeState {
  id: string;
  nodeId: NodeId;
  /** Stronghold the attack came from; loses a level if the players win. */
  fromNodeId: NodeId;
  stage: SiegeStage;
  /** -100 the town falls … +100 the siege breaks. */
  meter: number;
  intensity: 1 | 2 | 3;
  /** Elapsed game days since declaration. */
  days: number;
  bossSpawned: boolean;
  bossKilled: boolean;
  outcome: SiegeOutcome | null;
  /** Game day (elapsed) on which the outcome was decided. */
  resolvedAtDays: number | null;
  /** Everything defenders ever pushed, in meter points, including what a stage's ceiling swallowed. */
  pushed: number;
  /** The stronghold behind the attack fell: the army fights on without supplies. */
  cutOff: boolean;
}

export const SIEGE_DAYS = 7;
export const AFTERMATH_DAYS = 2;
export const COUNTER_OFFENSIVE = { nodeXpMult: 1.5, damageMult: 1.1, days: AFTERMATH_DAYS } as const;

/**
 * `floor` and `ceiling` hold the meter within a band per stage. A town can only be lost, and a siege
 * only be broken, in the climax: a campaign lasts its week however hard either side pushes on day one.
 */
export const STAGES: Readonly<Record<Exclude<SiegeStage, 'aftermath'>, { from: number; pressure: number; floor: number; ceiling: number; label: string }>> = {
  buildup: { from: 0, pressure: 0.3, floor: -20, ceiling: 20, label: 'Massing Forces' },
  skirmish: { from: 1, pressure: 0.8, floor: -50, ceiling: 45, label: 'Skirmishes' },
  assault: { from: 3, pressure: 1.2, floor: -85, ceiling: 75, label: 'Assault' },
  climax: { from: 5.5, pressure: 1.6, floor: -100, ceiling: 100, label: 'The Final Push' },
};
/** When the week runs out the town stands unless the meter is worse than this. Holding the line is a win. */
export const HOLD_THRESHOLD = -25;
/** Holding the line takes somebody on the line: with less than this pushed in the whole week it is a stalemate. */
export const MIN_PUSH = 12;
/** An army whose stronghold has fallen behind it presses this much less. */
export const CUT_OFF_PRESSURE = 0.6;

/**
 * What one person can do in a game day at full value, in CONTRIBUTION points (about two errands and
 * fifteen kills). Beyond that deeds count a quarter, so a week needs a week, and one night of
 * grinding cannot replace the town turning up.
 */
export const DAILY_EFFORT = 11;
export const OVERTIME_VALUE = 0.25;
/** Points `kind` is worth to someone who already did `today` points this game day. */
export function effortValue(kind: ContributionKind, today: number): number {
  const full = CONTRIBUTION[kind];
  // Morghul comes once and counts in full, whatever else happened that day.
  if (kind === 'boss') return full;
  const room = Math.max(0, DAILY_EFFORT - today);
  return Math.min(full, room) + Math.max(0, full - room) * OVERTIME_VALUE;
}

/**
 * Balanced in test/siege.test.ts: people who do their part (two errands and fifteen kills a day each)
 * hold out until Morghul comes and win, at any number and at every intensity that number is given;
 * half of that is not enough at the fiercest.
 */
const BASE_PRESSURE_PER_DAY = 13;

/** Small servers face a gentler tide. An empty server barely moves: nobody should lose a town asleep. */
export function populationScale(activePlayers: number): number {
  if (activePlayers <= 0) return 0.08;
  return Math.min(1.6, 0.35 + 0.08 * activePlayers);
}

/**
 * What one contribution is worth, 1 for someone alone. All defenders together push exactly as much
 * harder as the enemy does, so what decides a siege is how much each of them does, not how many they are.
 */
export function contributionScale(activePlayers: number): number {
  const n = Math.max(1, activePlayers);
  return populationScale(n) / (n * populationScale(1));
}

/** Meter points for a single defender. The boss counts in full for a crowd of any size. */
export const CONTRIBUTION = { kill: 0.15, elite: 0.5, champion: 1.5, supply: 3.3, sabotage: 3.8, clear: 2.9, boss: 30 } as const;
export type ContributionKind = keyof typeof CONTRIBUTION;

export function createSiege(id: string, nodeId: NodeId, fromNodeId: NodeId, intensity: 1 | 2 | 3): SiegeState {
  return { id, nodeId, fromNodeId, stage: 'buildup', meter: 0, intensity, days: 0, bossSpawned: false, bossKilled: false, outcome: null, resolvedAtDays: null, pushed: 0, cutOff: false };
}

export function stageForDay(days: number): Exclude<SiegeStage, 'aftermath'> {
  return days >= STAGES.climax.from ? 'climax' : days >= STAGES.assault.from ? 'assault' : days >= STAGES.skirmish.from ? 'skirmish' : 'buildup';
}

export type SiegeEvent = { k: 'stage'; stage: SiegeStage } | { k: 'boss' } | { k: 'resolved'; outcome: SiegeOutcome } | { k: 'over' };

const clampMeter = (v: number) => Math.max(-100, Math.min(100, v));

function resolve(s: SiegeState, outcome: SiegeOutcome, events: SiegeEvent[]): void {
  s.outcome = outcome;
  s.stage = 'aftermath';
  s.resolvedAtDays = s.days;
  events.push({ k: 'resolved', outcome }, { k: 'stage', stage: 'aftermath' });
}

/** What the enemy pushes the meter down by per game day, before the stage's floor. */
export function pressurePerDay(s: Pick<SiegeState, 'stage' | 'intensity' | 'cutOff'>, activePlayers: number): number {
  if (s.stage === 'aftermath') return 0;
  return BASE_PRESSURE_PER_DAY * STAGES[s.stage].pressure * (0.7 + 0.3 * s.intensity) * populationScale(activePlayers) * (s.cutOff ? CUT_OFF_PRESSURE : 1);
}
/** The same as it is felt: nothing falls further once the stage holds the meter up. */
export const isAtFloor = (s: Pick<SiegeState, 'stage' | 'meter'>): boolean => s.stage !== 'aftermath' && s.meter <= STAGES[s.stage].floor;

/** More pushing does not show on the meter until the next stage. It still counts for the one who did it. */
export const isAtCeiling = (s: Pick<SiegeState, 'stage' | 'meter'>): boolean => s.stage !== 'aftermath' && s.meter >= STAGES[s.stage].ceiling;

/** Elapsed day on which the present stage ends if nothing decides the siege earlier. */
export function stageEndsAt(s: SiegeState): number {
  switch (s.stage) {
    case 'buildup': return STAGES.skirmish.from;
    case 'skirmish': return STAGES.assault.from;
    case 'assault': return STAGES.climax.from;
    case 'climax': return SIEGE_DAYS;
    case 'aftermath': return (s.resolvedAtDays ?? s.days) + AFTERMATH_DAYS;
  }
}

/** Decided from outside: an admin, a test. */
export function decideSiege(s: SiegeState, outcome: SiegeOutcome): SiegeEvent[] {
  const events: SiegeEvent[] = [];
  if (s.stage !== 'aftermath') resolve(s, outcome, events);
  return events;
}

/**
 * How far an army marches: an Outpost threatens two roads out, a Keep or Citadel three, which is what
 * brings Dawnhold within reach. The Heartland itself only strikes at its doorstep, so pushing the
 * front back really does make the south safe.
 */
export const siegeReach = (id: NodeId, stronghold: number): number => (NODES[id].kind === 'heartland' ? 2 : stronghold >= 2 ? 3 : 2);

/** A siege needs a living player settlement to stand against it. */
export const canBeBesieged = (states: NodeStates, id: NodeId): boolean => NODES[id].kind !== 'heartland' && isRefuge(states[id]);

/**
 * The stronghold an attack on `id` comes from: the strongest within reach, the nearer one if equal.
 * The Heartland only when there is nothing else, because beating it back costs it nothing.
 */
export function siegeSource(states: NodeStates, id: NodeId, reach?: number): NodeId | null {
  const rank = (o: NodeId): number => (NODES[o].kind === 'heartland' ? 0 : 100) + states[o].stronghold * 10 - hopDistance(id, o);
  const near = NODE_IDS.filter((o) => o !== id && states[o].owner === 'ai' && hopDistance(id, o) <= (reach ?? siegeReach(o, states[o].stronghold)));
  return near.sort((a, b) => rank(b) - rank(a))[0] ?? null;
}

// ── Morghul ─────────────────────────────────────────────────────────────────────

/** Small groups are measured one by one: alone he is hard, not hopeless. Index 0 is one player. */
const SMALL_GROUPS: readonly { hp: number; power: number }[] = [{ hp: 0.25, power: 0.16 }, { hp: 1.45, power: 0.5 }, { hp: 2.4, power: 0.75 }, { hp: 3.45, power: 0.9 }];
/** Where one formula takes over. */
const GROUP = 5;
const crowd = (players: number): number => Math.max(1, Math.min(40, Math.round(players)));
/** Health, as a multiple of what the enemy table says. Grows a little slower than the crowd: not everyone hits all the time. */
export const bossHpScale = (players: number): number => SMALL_GROUPS[crowd(players) - 1]?.hp ?? crowd(players) ** 0.94;
/** How hard he hits, relative to a group of five. Bigger crowds bring healers. */
export const bossPowerScale = (players: number): number => SMALL_GROUPS[crowd(players) - 1]?.power ?? (crowd(players) / GROUP) ** 0.25;

// ── What defenders earn ─────────────────────────────────────────────────────────

export type SiegeBracket = 1 | 2 | 3;
export const BRACKET_NAMES: Readonly<Record<SiegeBracket, string>> = { 1: 'Defender', 2: 'Veteran', 3: 'Champion' };
/** In CONTRIBUTION points: a few kills; two errands; half a week's work, or Morghul and an errand or two. */
const BRACKETS: Readonly<Record<SiegeBracket, number>> = { 1: 0.4, 2: 5, 3: 34 };

/** Null: was hardly there. */
export function siegeBracket(effort: number): SiegeBracket | null {
  return effort >= BRACKETS[3] ? 3 : effort >= BRACKETS[2] ? 2 : effort >= BRACKETS[1] ? 1 : null;
}

/** Losing pays less, never nothing. What someone already has is not touched either way. */
export function siegeReward(bracket: SiegeBracket, outcome: SiegeOutcome, level: number): { xp: number; item: Rarity | null } {
  if (outcome === 'stalemate') return { xp: 0, item: null };
  const won = outcome === 'victory';
  const item: Rarity | null = won ? ({ 1: 'uncommon', 2: 'rare', 3: 'epic' } as const)[bracket] : ({ 1: null, 2: 'uncommon', 3: 'rare' } as const)[bracket];
  return { xp: Math.round((90 + 42 * level) * [0, 1.5, 3.5, 7][bracket]! * (won ? 1 : 0.5)), item };
}

/** Mutates the siege. Split into small steps so a big time jump still walks through every stage. */
export function stepSiege(s: SiegeState, dtDays: number, activePlayers: number): SiegeEvent[] {
  const events: SiegeEvent[] = [];
  let left = dtDays;
  while (left > 1e-9) {
    const dt = Math.min(left, 0.05);
    left -= dt;
    s.days += dt;
    if (s.stage === 'aftermath') {
      if (s.days - (s.resolvedAtDays ?? 0) >= AFTERMATH_DAYS) { events.push({ k: 'over' }); return events; }
      continue;
    }
    const stage = stageForDay(s.days);
    if (stage !== s.stage) {
      s.stage = stage;
      events.push({ k: 'stage', stage });
      if (stage === 'climax' && !s.bossSpawned) { s.bossSpawned = true; events.push({ k: 'boss' }); }
    }
    const drop = pressurePerDay(s, activePlayers) * dt;
    s.meter = clampMeter(Math.max(s.meter - drop, Math.min(s.meter, STAGES[stage].floor)));
    if (s.meter <= -100) resolve(s, 'defeat', events);
    else if (s.days >= SIEGE_DAYS) resolve(s, s.meter <= HOLD_THRESHOLD ? 'defeat' : s.pushed >= MIN_PUSH ? 'victory' : 'stalemate', events);
  }
  return events;
}

/**
 * One deed by a defender. `today` is what this person already did this game day (effort points);
 * add the returned `effort` to it, and to their tally for the reward.
 */
export function contribute(s: SiegeState, kind: ContributionKind, activePlayers: number, today = 0): { gained: number; effort: number; events: SiegeEvent[] } {
  if (s.stage === 'aftermath') return { gained: 0, effort: 0, events: [] };
  const before = s.meter;
  if (kind === 'boss') s.bossKilled = true;
  const effort = effortValue(kind, today);
  const push = effort * (kind === 'boss' ? 1 : contributionScale(activePlayers));
  s.pushed += push;
  s.meter = clampMeter(Math.min(s.meter + push, Math.max(s.meter, STAGES[s.stage].ceiling)));
  const events: SiegeEvent[] = [];
  if (s.meter >= 100) resolve(s, 'victory', events);
  return { gained: s.meter - before, effort, events };
}

/** 0 intact, 1 damaged, 2 burning, 3 breached. Drives the town's visuals. */
export function townDamage(s: Pick<SiegeState, 'meter' | 'stage' | 'outcome'> | null): 0 | 1 | 2 | 3 {
  if (!s) return 0;
  if (s.stage === 'aftermath') return s.outcome === 'defeat' ? 3 : 1;
  return s.meter <= -70 ? 3 : s.meter <= -40 ? 2 : s.meter <= -12 ? 1 : 0;
}
