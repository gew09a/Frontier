import { z } from 'zod';
import { NODES, NODE_IDS, canAiHold, neighbors, type NodeId, type NodeStates } from './data/nodes.ts';
import { siegeSource } from './data/siege.ts';

/**
 * The DM contract. A provider (live model or mock) sees only WorldTelemetrySnapshot and may
 * return only DMDirective. Every lever it has is one of the actions below; there is no other
 * path from the model to the world.
 */

const nodeId = z.enum(NODE_IDS as [NodeId, ...NodeId[]]);
const days = z.number().min(0.5).max(7);

export const dmActionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('move_forces'), from: nodeId, to: nodeId, strength: z.number().int().min(1).max(3) }),
  z.strictObject({ type: z.literal('build_stronghold'), node: nodeId }),
  z.strictObject({ type: z.literal('upgrade_stronghold'), node: nodeId }),
  z.strictObject({ type: z.literal('declare_siege'), node: nodeId, intensity: z.number().int().min(1).max(3), reason: z.string().min(1).max(200) }),
  z.strictObject({ type: z.literal('escalate_siege'), node: nodeId, reason: z.string().min(1).max(200) }),
  z.strictObject({ type: z.literal('spawn_siege_quest'), node: nodeId, template: z.enum(['supply', 'sabotage', 'clear']), title: z.string().min(3).max(60), flavor: z.string().min(1).max(240) }),
  z.strictObject({ type: z.literal('spawn_world_boss'), node: nodeId, name: z.string().min(2).max(32) }),
  z.strictObject({ type: z.literal('set_mob_affix'), node: nodeId, affix: z.enum(['swift', 'burning', 'armored', 'frenzied']), days }),
  z.strictObject({ type: z.literal('set_loot_modifier'), node: nodeId, rarityBonus: z.number().min(0).max(0.15), days }),
  z.strictObject({ type: z.literal('publish_rumor'), node: nodeId, text: z.string().min(1).max(240) }),
]);
export type DMAction = z.infer<typeof dmActionSchema>;

export const dmDirectiveSchema = z.strictObject({
  version: z.literal(1),
  /** One line a human can approve on: what happens and why it is fun. */
  summary: z.string().min(1).max(600),
  /** Pacing intent for the coming period. */
  tension: z.enum(['breather', 'rising', 'climax', 'aftermath']),
  reasoning: z.string().min(1).max(1500),
  actions: z.array(dmActionSchema).max(8),
});
export type DMDirective = z.infer<typeof dmDirectiveSchema>;

export type DirectiveStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED' | 'FAILED';

export const worldTelemetrySchema = z.strictObject({
  version: z.literal(1),
  takenAt: z.string(),
  gameDay: z.number(),
  population: z.strictObject({ online: z.number(), active24h: z.number(), active7d: z.number(), avgLevel: z.number(), byClass: z.record(z.string(), z.number()) }),
  nodes: z.array(z.strictObject({
    id: nodeId, name: z.string(), kind: z.enum(['heartland', 'frontier', 'player']), owner: z.enum(['player', 'ai', 'neutral']),
    tier: z.number(), xp: z.number(), stronghold: z.number(), pressure: z.number(), ruined: z.boolean(), neighbors: z.array(nodeId),
    /** Player-minutes spent here since the last snapshot window. */
    traffic: z.number(),
    /** Enemy strongholds: 0 to 100 toward the next level. At 100 it is ripe, and waits for a directive. Elsewhere 0; there `pressure` says the same about a first stronghold. */
    growth: z.number().optional(),
  })),
  /** What is in force right now, the DM's own doing included. */
  effects: z.array(z.strictObject({ node: nodeId.nullable(), kind: z.string(), affix: z.string().nullable(), daysLeft: z.number() })).optional(),
  /** Game day of the last world boss outside a siege. */
  lastBossDay: z.number().nullable().optional(),
  combat: z.strictObject({ kills: z.number(), deaths: z.number(), wipeRate: z.number(), /** Share of elite, commander and boss fights that players won. */ clearRate: z.number(), bossKills: z.number(), strongholdsRazed: z.number() }),
  quests: z.strictObject({ accepted: z.number(), completed: z.number(), byKind: z.record(z.string(), z.number()) }),
  sieges: z.strictObject({
    active: z.array(z.strictObject({ node: nodeId, stage: z.string(), meter: z.number(), days: z.number(), intensity: z.number() })),
    recent: z.array(z.strictObject({ node: nodeId, outcome: z.enum(['victory', 'defeat', 'stalemate']), endedDay: z.number(), finalMeter: z.number() })),
  }),
  /** The DM's own memory: what it did, whether a human accepted it, and what came of it. */
  history: z.array(z.strictObject({ day: z.number(), tension: z.string(), summary: z.string(), status: z.string(), outcome: z.string().nullable(), /** What the human game master wrote when deciding. */ note: z.string().nullable() })),
});
export type WorldTelemetrySnapshot = z.infer<typeof worldTelemetrySchema>;

export const GUARDRAILS = {
  /** Quiet game days after a siege ends before another may be declared. */
  siegeCooldownDays: 3,
  /** Same town is left alone for longer. */
  sameNodeCooldownDays: 10,
  /** Wipe rate above which the DM may not raise the heat. */
  maxWipeRate: 0.6,
  maxSiegesFor: (active: number) => (active >= 20 ? 2 : 1),
  maxIntensityFor: (active: number) => (active >= 15 ? 3 : active >= 5 ? 2 : 1),
  /** Sum of move_forces strength in one directive. */
  maxForcesFor: (active: number) => (active >= 15 ? 6 : active >= 5 ? 4 : 2),
  /** A world boss is a group fight and an event, not weather. */
  minPlayersForBoss: 3,
  bossCooldownDays: 4,
  /** Nodes with an affix on their enemies at the same time, running ones included. */
  maxAffixes: 2,
  maxAffixDaysFor: (active: number) => (active >= 5 ? 7 : 3),
  /** Below this average level the starting lands are off limits for bosses and the harsher affixes. */
  starterLevel: 6,
} as const;

/** Where new characters learn the game. */
const isStarter = (id: NodeId): boolean => NODES[id].mobLevel[1] <= 3;

export interface GuardrailContext {
  gameDay: number;
  states: NodeStates;
  activePlayers: number;
  wipeRate: number;
  activeSieges: { node: NodeId; intensity: number }[];
  recentSieges: { node: NodeId; endedDay: number }[];
  worldBossAlive: boolean;
  /** Average level of active players. */
  avgLevel: number;
  /** Nodes whose enemies carry an affix right now. */
  affixedNodes: NodeId[];
  /** Game day the last world boss outside a siege appeared, or null. */
  lastBossDay: number | null;
}

export interface Violation { index: number; action: DMAction['type']; rule: string; message: string }

/**
 * Rule-check a schema-valid directive against the live world. Run twice: when a directive is
 * proposed (to trim it) and again at approval time, because the world moves in between.
 */
export function checkGuardrails(d: DMDirective, ctx: GuardrailContext): Violation[] {
  const out: Violation[] = [];
  let sieges = ctx.activeSieges.length;
  let raises = 0, bosses = ctx.worldBossAlive ? 1 : 0, forces = 0;
  const affixed = new Set(ctx.affixedNodes);
  const calm = d.tension === 'breather' || d.tension === 'aftermath';
  const struggling = ctx.wipeRate > GUARDRAILS.maxWipeRate;
  const wipes = `${Math.round(ctx.wipeRate * 100)}%`;
  const seen = new Set<string>();
  d.actions.forEach((a, index) => {
    const fail = (rule: string, message: string) => out.push({ index, action: a.type, rule, message });
    const st = 'node' in a ? ctx.states[a.node] : null;
    const name = 'node' in a ? NODES[a.node].name : '';
    const dedupe = `${a.type}:${'node' in a ? a.node : 'from' in a ? `${a.from}>${a.to}` : ''}:${'template' in a ? a.template : ''}`;
    const tooHot = () => { if (calm) fail('tension', `A ${d.tension === 'breather' ? 'breather' : 'quiet aftermath'} is time to rest: this raises the heat.`); };
    if (a.type !== 'publish_rumor' && seen.has(dedupe)) fail('duplicate', `Duplicate ${a.type}${name ? ` on ${name}` : ''}.`);
    seen.add(dedupe);
    switch (a.type) {
      case 'move_forces':
        if (ctx.states[a.from].owner !== 'ai') fail('not_ai_ground', `${NODES[a.from].name} is not held by the AI.`);
        if (!neighbors(a.from).includes(a.to)) fail('not_adjacent', `${NODES[a.from].name} and ${NODES[a.to].name} are not connected.`);
        forces += a.strength;
        if (forces > GUARDRAILS.maxForcesFor(ctx.activePlayers)) fail('population', `Forces of ${forces} in all are too much for ${ctx.activePlayers} active players (max ${GUARDRAILS.maxForcesFor(ctx.activePlayers)}).`);
        if (a.strength > 1) tooHot();
        break;
      case 'build_stronghold':
      case 'upgrade_stronghold':
        tooHot();
        if (++raises > 1) fail('one_stronghold', 'Only one stronghold may be built or upgraded per directive.');
        if (!canAiHold(ctx.states, a.node)) fail('cannot_hold', `The AI cannot hold ${name}: it must be frontier ground next to AI territory with no player settlement.`);
        else if (a.type === 'build_stronghold' && st!.stronghold > 0) fail('already_built', `${name} already has a stronghold.`);
        else if (a.type === 'upgrade_stronghold' && st!.stronghold === 0) fail('nothing_to_upgrade', `${name} has no stronghold to upgrade.`);
        else if (st!.stronghold >= 3) fail('max_level', `${name} is already a Citadel.`);
        break;
      case 'declare_siege': {
        tooHot();
        if (st!.owner !== 'player' || st!.tier < 1) { fail('bad_target', `${name} is not a player settlement.`); break; }
        if (ctx.activeSieges.some((s) => s.node === a.node)) { fail('already_sieged', `${name} is already under siege.`); break; }
        if (!siegeSource(ctx.states, a.node)) fail('no_front', `No stronghold is close enough to march on ${name}.`);
        if (++sieges > GUARDRAILS.maxSiegesFor(ctx.activePlayers)) fail('too_many_sieges', `Only ${GUARDRAILS.maxSiegesFor(ctx.activePlayers)} siege(s) at once for ${ctx.activePlayers} active players.`);
        if (a.intensity > GUARDRAILS.maxIntensityFor(ctx.activePlayers)) fail('population', `Intensity ${a.intensity} is too much for ${ctx.activePlayers} active players (max ${GUARDRAILS.maxIntensityFor(ctx.activePlayers)}).`);
        const last = Math.max(-Infinity, ...ctx.recentSieges.map((s) => s.endedDay));
        if (ctx.gameDay - last < GUARDRAILS.siegeCooldownDays) fail('breathing_room', `Last siege ended ${(ctx.gameDay - last).toFixed(1)} days ago; players get ${GUARDRAILS.siegeCooldownDays}.`);
        const lastHere = Math.max(-Infinity, ...ctx.recentSieges.filter((s) => s.node === a.node).map((s) => s.endedDay));
        if (ctx.gameDay - lastHere < GUARDRAILS.sameNodeCooldownDays) fail('same_node', `${name} was besieged recently.`);
        if (ctx.wipeRate > GUARDRAILS.maxWipeRate) fail('struggling', `Players are wiping too often (${Math.round(ctx.wipeRate * 100)}%) for a new siege.`);
        break;
      }
      case 'escalate_siege': {
        tooHot();
        const s = ctx.activeSieges.find((x) => x.node === a.node);
        if (!s) { fail('no_siege', `${name} is not under siege.`); break; }
        if (s.intensity + 1 > GUARDRAILS.maxIntensityFor(ctx.activePlayers)) fail('population', `Escalating ${name} exceeds the cap for ${ctx.activePlayers} active players.`);
        if (ctx.wipeRate > GUARDRAILS.maxWipeRate) fail('struggling', `Players are wiping too often (${Math.round(ctx.wipeRate * 100)}%) to escalate.`);
        break;
      }
      case 'spawn_siege_quest':
        if (!ctx.activeSieges.some((s) => s.node === a.node) && !d.actions.some((o) => o.type === 'declare_siege' && o.node === a.node)) fail('no_siege', `${name} is not under siege.`);
        break;
      case 'spawn_world_boss':
        tooHot();
        if (++bosses > 1) fail('one_boss', 'Only one world boss may be alive at a time.');
        if (ctx.activePlayers < GUARDRAILS.minPlayersForBoss) fail('population', `A world boss needs at least ${GUARDRAILS.minPlayersForBoss} active players; there ${ctx.activePlayers === 1 ? 'is' : 'are'} ${ctx.activePlayers}.`);
        if (ctx.lastBossDay !== null && ctx.gameDay - ctx.lastBossDay < GUARDRAILS.bossCooldownDays) fail('breathing_room', `The last world boss came ${(ctx.gameDay - ctx.lastBossDay).toFixed(1)} days ago; players get ${GUARDRAILS.bossCooldownDays}.`);
        if (struggling) fail('struggling', `Players are wiping too often (${wipes}) for a world boss.`);
        if (isStarter(a.node) && ctx.avgLevel < GUARDRAILS.starterLevel) fail('starter', `${name} is where new players learn the game.`);
        break;
      case 'set_mob_affix': {
        const harsh = a.affix === 'frenzied' || a.affix === 'burning';
        if (harsh) tooHot();
        affixed.add(a.node);
        if (affixed.size > GUARDRAILS.maxAffixes) fail('too_many_affixes', `Enemies may be changed in ${GUARDRAILS.maxAffixes} places at once.`);
        if (a.days > GUARDRAILS.maxAffixDaysFor(ctx.activePlayers)) fail('population', `At most ${GUARDRAILS.maxAffixDaysFor(ctx.activePlayers)} days with ${ctx.activePlayers} active players.`);
        if (harsh && struggling) fail('struggling', `Players are wiping too often (${wipes}) for harsher enemies.`);
        if (harsh && isStarter(a.node) && ctx.avgLevel < GUARDRAILS.starterLevel) fail('starter', `${name} is where new players learn the game.`);
        break;
      }
      case 'set_loot_modifier': case 'publish_rumor':
        break;
    }
  });
  return out;
}

/** Drop the offending actions. Returns the trimmed directive and what was removed. */
export function trimDirective(d: DMDirective, ctx: GuardrailContext): { directive: DMDirective; removed: Violation[] } {
  const removed: Violation[] = [];
  let cur = d;
  // Removing one action can invalidate another (a quest for a siege that was just cut), so repeat until stable.
  for (let i = 0; i < 9; i++) {
    const v = checkGuardrails(cur, ctx);
    if (v.length === 0) break;
    removed.push(...v);
    const bad = new Set(v.map((x) => x.index));
    cur = { ...cur, actions: cur.actions.filter((_, idx) => !bad.has(idx)) };
  }
  return { directive: cur, removed };
}
