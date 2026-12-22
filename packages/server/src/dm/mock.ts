import { NODES, STRONGHOLD_NAMES, TIER_NAMES, canAiHold, hashString, hopDistance, mulberry32, siegeSource, type NodeId, type NodeStates, type Rng } from '@frontier/shared';
import { GUARDRAILS, checkGuardrails, trimDirective, type DMAction, type DMDirective, type GuardrailContext, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { AFFIX_WHY, BOSS_NAMES, ESCALATIONS, QUESTS, RUMORS, SIEGE_REASONS, fill, pick } from './mockText.ts';
import type { DmProvider } from './provider.ts';

/**
 * The dungeon master that needs no key and no network. The same snapshot always gives the same
 * proposal. It reads the room first (is anyone there, do they struggle, are they bored, is there a
 * siege), and only if nothing calls for an answer it follows the arc of a good evening:
 * breather, rising, climax, aftermath, and again.
 */
type Tension = DMDirective['tension'];
type NodeView = WorldTelemetrySnapshot['nodes'][number];
type Affix = Extract<DMAction, { type: 'set_mob_affix' }>['affix'];
type Siege = WorldTelemetrySnapshot['sieges']['active'][number];

/** What the snapshot means. */
interface Room {
  s: WorldTelemetrySnapshot;
  rng: Rng;
  ctx: GuardrailContext;
  states: NodeStates;
  active: number;
  /** Player settlements, the most important first. */
  towns: NodeView[];
  /** Where most of the playing happens. */
  busiest: NodeView;
  /** A place on the player side nobody goes to, while others are busy. */
  neglected: NodeView | null;
  /** A town that has left all others behind. */
  runaway: NodeView | null;
  /** Strongholds outside the Heartland. */
  enemy: NodeView[];
  struggling: boolean;
  bored: boolean;
  /** Tension of the last directive a person approved. */
  last: Tension | null;
  /** How many proposals in a row a person has turned down. */
  rejected: number;
}
interface Plan { tension: Tension; summary: string; why: string; actions: DMAction[] }

const STRUGGLING = 0.45;
/** Pressure or growth at which a place waits for its stronghold. */
const RIPE = 100;
const name = (id: NodeId): string => NODES[id].name;

const has = (s: WorldTelemetrySnapshot, kind: string): boolean => (s.effects ?? []).some((e) => e.kind === kind);

/** The rules as far as they can be known from a snapshot. The server checks again against the real world. */
export function contextOf(s: WorldTelemetrySnapshot): GuardrailContext {
  const states = Object.fromEntries(s.nodes.map((n) => [n.id, { id: n.id, owner: n.owner, tier: n.tier, xp: n.xp, stronghold: n.stronghold, strongholdGrowth: n.growth ?? 0, pressure: n.pressure, ruined: n.ruined, pvpEnabled: false }])) as unknown as NodeStates;
  return { gameDay: s.gameDay, states, activePlayers: s.population.active24h, wipeRate: s.combat.wipeRate, activeSieges: s.sieges.active, recentSieges: s.sieges.recent,
    avgLevel: s.population.avgLevel, lastBossDay: s.lastBossDay ?? null, worldBossAlive: has(s, 'boss'), affixedNodes: (s.effects ?? []).flatMap((e) => (e.kind === 'affix' && e.node ? [e.node] : [])) };
}

function readRoom(s: WorldTelemetrySnapshot, seed: string): Room {
  const ctx = contextOf(s);
  const grounds = s.nodes.filter((n) => n.kind !== 'heartland');
  const towns = grounds.filter((n) => n.owner === 'player' && n.tier >= 1).sort((a, b) => b.tier - a.tier || b.traffic - a.traffic || b.xp - a.xp);
  const byTraffic = [...grounds].sort((a, b) => b.traffic - a.traffic || b.tier - a.tier);
  const minutes = grounds.reduce((n, g) => n + g.traffic, 0);
  const quiet = grounds.filter((n) => n.kind === 'player' && n.owner !== 'ai' && n.traffic < (minutes / grounds.length) * 0.15);
  const [first, second] = towns;
  const verdicts = s.history.filter((h) => h.status === 'APPROVED' || h.status === 'REJECTED');
  let rejected = 0;
  while (verdicts.at(-1 - rejected)?.status === 'REJECTED') rejected++;
  return {
    s, ctx, states: ctx.states, rng: mulberry32(hashString(`${seed}:${Math.floor(s.gameDay)}`)), active: s.population.active24h, towns, busiest: byTraffic[0]!,
    neglected: minutes >= 30 && quiet.length > 0 ? quiet.sort((a, b) => a.traffic - b.traffic || a.tier - b.tier)[0]! : null,
    runaway: first && (first.tier >= 3 || first.tier - (second?.tier ?? 0) >= 2) ? first : null,
    enemy: grounds.filter((n) => n.owner === 'ai'),
    struggling: s.combat.wipeRate > STRUGGLING, bored: s.combat.kills >= 40 && s.combat.deaths === 0,
    last: (verdicts.filter((h) => h.status === 'APPROVED').at(-1)?.tension as Tension | undefined) ?? null, rejected,
  };
}

// ── The levers, with taste ──────────────────────────────────────────────────────

const rumor = (r: Room, kind: keyof typeof RUMORS, node: NodeId, other?: NodeId): DMAction => {
  const lines = RUMORS[kind].filter((l) => other !== undefined || !l.includes('{m}'));
  return { type: 'publish_rumor', node, text: fill(pick(r.rng, lines), name(node), other ? name(other) : '') };
};
const loot = (node: NodeId, rarityBonus: number, days: number): DMAction => ({ type: 'set_loot_modifier', node, rarityBonus, days });
type Twist = Extract<DMAction, { type: 'set_mob_affix' }>;
/** The nastiest kind that is allowed there: `kinds` in random order, then the mild ones. Null when enemies are changed in enough places already. */
function affix(r: Room, node: NodeId, days: number, kinds: readonly Affix[]): Twist | null {
  const first = pick(r.rng, kinds);
  for (const kind of [first, ...kinds, 'swift', 'armored'] as const) {
    const a: Twist = { type: 'set_mob_affix', node, affix: kind, days: Math.min(days, GUARDRAILS.maxAffixDaysFor(r.active)) };
    if (allowed(r, a)) return a;
  }
  return null;
}
/** Whether the rules let it pass on its own, in a tense week. */
const allowed = (r: Room, a: DMAction): boolean => checkGuardrails({ version: 1, summary: '-', tension: 'climax', reasoning: '-', actions: [a] }, r.ctx).length === 0;
const quest = (r: Room, node: NodeId, template: keyof typeof QUESTS): DMAction => {
  const { title, flavor } = pick(r.rng, QUESTS[template]);
  return { type: 'spawn_siege_quest', node, template, title, flavor: fill(flavor, name(node)) };
};
const closest = (nodes: readonly NodeView[], to: NodeId): NodeView | undefined => [...nodes].sort((a, b) => hopDistance(a.id, to) - hopDistance(b.id, to) || b.stronghold - a.stronghold)[0];

/** Soldiers on the road towards `target`, from whichever stronghold is nearest. */
function patrol(r: Room, target: NodeId, strength: number): DMAction | null {
  const from = closest(r.enemy, target);
  const to = from && [...from.neighbors].filter((id) => r.states[id].owner !== 'ai').sort((a, b) => hopDistance(a, target) - hopDistance(b, target))[0];
  return from && to ? { type: 'move_forces', from: from.id, to, strength } : null;
}

/**
 * The enemy digs in where it has gathered the strength to: at ripe places, the one closest to
 * `target` first. Without any stronghold at all it needs a first one to be an enemy.
 */
function fortify(r: Room, target: NodeId): DMAction | null {
  const free = r.s.nodes.filter((n) => n.stronghold === 0 && canAiHold(r.states, n.id));
  const site = closest(free.filter((n) => n.pressure >= RIPE), target), grown = closest(r.enemy.filter((n) => n.stronghold < 3 && (n.growth ?? 0) >= RIPE), target);
  if (site && (!grown || hopDistance(site.id, target) <= hopDistance(grown.id, target))) return { type: 'build_stronghold', node: site.id };
  if (grown) return { type: 'upgrade_stronghold', node: grown.id };
  const first = r.enemy.length === 0 ? closest(free, target) : undefined;
  return first ? { type: 'build_stronghold', node: first.id } : null;
}

/** A siege nobody could object to, against the town that makes the best story; null when the rules or the map do not allow one. */
function siege(r: Room): Extract<DMAction, { type: 'declare_siege' }> | null {
  const max = GUARDRAILS.maxIntensityFor(r.active);
  const targets = [...r.towns].sort((a, b) => worth(r, b) - worth(r, a));
  for (const t of targets) {
    const from = siegeSource(r.states, t.id);
    if (!from) continue;
    // A village gets a gentle first war. Whoever turned down the last proposal gets a smaller one.
    const intensity = Math.max(1, Math.min(max, t.tier >= 3 ? 3 : t.tier) - (r.rejected > 0 ? 1 : 0));
    const why = r.runaway?.id === t.id ? SIEGE_REASONS.runaway : r.busiest.id === t.id ? SIEGE_REASONS.busy : SIEGE_REASONS.any;
    const action = { type: 'declare_siege', node: t.id, intensity, reason: fill(pick(r.rng, why), name(t.id), name(from)) } as const;
    if (allowed(r, action)) return action;
  }
  return null;
}
const worth = (r: Room, t: NodeView): number => t.tier * 3 + (r.runaway?.id === t.id ? 4 : 0) + (r.busiest.id === t.id ? 3 : 0) + Math.min(3, t.traffic / 60);

// ── Moods ───────────────────────────────────────────────────────────────────────

/** Nobody is there. Nothing happens to the towns of people who are asleep. */
function empty(r: Room): Plan {
  const home = r.towns[0]?.id ?? 'dawnhold';
  return {
    tension: 'breather', summary: `Quiet days: nobody has been around, so nothing is attacked. Whoever returns to ${name(home)} finds a small welcome.`,
    why: `Nobody played in the last day (${r.s.population.active7d} in the last week). Losing ground while away is not fun, so the enemy holds still.`,
    actions: [loot(home, 0.05, 3), rumor(r, 'empty', home)],
  };
}

function relief(r: Room): Plan {
  const at = r.busiest.id;
  return {
    tension: 'breather', summary: `Players are dying a lot, so the pressure comes off: better loot around ${name(at)} and no new threats.`,
    why: `${r.s.combat.deaths} deaths against ${r.s.combat.kills} kills is a wipe rate of ${percent(r.s.combat.wipeRate)}. More heat would only frustrate; a few good drops help more than words.`,
    actions: [loot(at, 0.1, 2), ...(r.neglected ? [loot(r.neglected.id, 0.05, 2)] : []), rumor(r, 'relief', at)],
  };
}

function duringSiege(r: Room, s: Siege): Plan {
  const at = s.node, late = s.stage === 'assault' || s.stage === 'climax', tension: Tension = late ? 'climax' : 'rising';
  const from = siegeSource(r.states, at) ?? undefined, score = `the meter stands at ${Math.round(s.meter)} on day ${s.days.toFixed(1)}`;
  if (r.struggling || s.meter < -45) {
    return {
      tension, summary: `${name(at)} is about to break. The defenders get two errands that count and better loot, so that a comeback is possible.`,
      why: `In the siege of ${name(at)} ${score}. A lost cause is as dull as a sure win: help that has to be earned keeps it open.`,
      actions: [quest(r, at, 'supply'), quest(r, at, 'clear'), loot(at, 0.08, 1.5), rumor(r, 'losing', at)],
    };
  }
  const room = s.intensity < GUARDRAILS.maxIntensityFor(r.active);
  if (s.meter > 35 && room) {
    return {
      tension, summary: `The defenders of ${name(at)} are winning easily, so the enemy commits its reserve.`,
      why: `In the siege of ${name(at)} ${score}, too comfortable for a finale. One step more intensity is within what ${r.active} players can take, and sabotage gives them an answer.`,
      actions: [{ type: 'escalate_siege', node: at, reason: fill(pick(r.rng, ESCALATIONS), name(at)) }, quest(r, at, 'sabotage'), rumor(r, 'holding', at)],
    };
  }
  const twist = affix(r, from && from !== 'cinder_throne' ? from : at, 1.5, late ? ['armored', 'burning'] : ['swift', 'frenzied']);
  return {
    tension, summary: `The fight for ${name(at)} goes on with a new errand${twist ? ` and ${twist.affix} enemies around ${name(twist.node)}` : ''}.`,
    why: `In the siege of ${name(at)} ${score}: exciting as it is. It needs variety, not force${twist ? `, and ${AFFIX_WHY[twist.affix]}` : ''}.`,
    actions: [quest(r, at, late ? 'sabotage' : pick(r.rng, ['supply', 'clear'] as const)), ...(twist ? [twist] : []), rumor(r, 'holding', at)],
  };
}

function afterSiege(r: Room, over: WorldTelemetrySnapshot['sieges']['recent'][number]): Plan {
  const near = r.towns.find((t) => t.id !== over.node)?.id ?? 'dawnhold';
  if (over.outcome === 'victory') {
    return {
      tension: 'aftermath', summary: `${name(over.node)} has held. The players get time and loot to enjoy it before anything else happens.`,
      why: `The siege ended ${(r.s.gameDay - over.endedDay).toFixed(1)} days ago with the meter at ${Math.round(over.finalMeter)}. A victory needs room to be felt, and the rules want ${GUARDRAILS.siegeCooldownDays} quiet days anyway.`,
      actions: [loot(over.node, 0.1, 2), rumor(r, 'victory', over.node)],
    };
  }
  if (over.outcome === 'stalemate') {
    return {
      tension: 'aftermath', summary: `The army before ${name(over.node)} went home, because hardly anybody came to fight it. A quiet stretch, and a reason to look at ${name(over.node)} again.`,
      why: `The siege ended ${(r.s.gameDay - over.endedDay).toFixed(1)} days ago without a winner. That was too much for the people who are here, or came at the wrong time: the next one should be smaller and announced better.`,
      actions: [loot(over.node, 0.06, 2), rumor(r, 'breather', over.node)],
    };
  }
  return {
    tension: 'aftermath', summary: `${name(over.node)} has fallen. Good loot around the ruins gives the players a reason to go back and rebuild.`,
    why: `The siege was lost ${(r.s.gameDay - over.endedDay).toFixed(1)} days ago. A defeat is a good story only if the next chapter is a way back, so no new threats for now.`,
    actions: [loot(over.node, 0.12, 3), rumor(r, 'defeat', over.node, near)],
  };
}

/** Lots of kills and not one death: something with teeth. Null when neither a boss nor livelier enemies are allowed. */
function hunt(r: Room, tension: Tension, why: string): Plan | null {
  const wild = r.s.nodes.filter((n) => n.kind === 'frontier');
  const lair = closest(wild, r.busiest.id)?.id ?? 'broken_spire', boss = { type: 'spawn_world_boss', node: lair, name: pick(r.rng, BOSS_NAMES) } as const;
  const comes = allowed(r, boss), twist = affix(r, r.busiest.id, 2, ['frenzied', 'burning', 'swift']);
  if (!comes && !twist) return null;
  const livelier = twist ? `the enemies around ${name(twist.node)} turn ${twist.affix}` : '';
  return {
    tension, summary: `${comes ? `${boss.name} appears at ${name(lair)}${twist ? `, and ${livelier}` : ''}` : livelier.replace('the', 'The')}. ${comes ? 'A hunt for those who find everything too easy.' : 'Something new for those who find everything too easy.'}`,
    why: `${why}${comes ? ' A boss is a danger people choose for themselves.' : ''}${twist ? ` For everybody else: ${AFFIX_WHY[twist.affix]}.` : ''}`,
    actions: [...(comes ? [boss] : []), ...(twist ? [twist] : []), loot(comes ? lair : r.busiest.id, 0.08, 2), rumor(r, 'hunt', comes ? lair : r.busiest.id)],
  };
}

function rising(r: Room): Plan {
  const target = r.runaway ?? r.towns[0] ?? r.busiest, dig = fortify(r, target.id), march = patrol(r, target.id, r.active >= 10 ? 2 : 1);
  const ripe = dig?.type === 'upgrade_stronghold' || (dig?.type === 'build_stronghold' && r.states[dig.node].pressure >= RIPE);
  const actions = [dig, r.runaway || !dig ? march : null].filter((a) => a !== null);
  const what = dig?.type === 'build_stronghold' ? `The enemy digs in at ${name(dig.node)}` : dig?.type === 'upgrade_stronghold' ? `The enemy strengthens ${name(dig.node)}` : 'Enemy patrols move closer';
  if (r.neglected) actions.push(loot(r.neglected.id, 0.08, 3), rumor(r, 'neglected', r.neglected.id));
  actions.push(rumor(r, 'rising', target.id, dig && 'node' in dig ? dig.node : march?.type === 'move_forces' ? march.from : undefined));
  return {
    tension: 'rising', actions,
    summary: `${what}, within reach of ${target.name}.${r.neglected ? ` Better loot draws people to ${r.neglected.name}, where nobody goes.` : ''}`,
    why: `${r.runaway ? `${target.name} is a ${TIER_NAMES[target.tier as 0]} and far ahead of every other town, so it is the one that gets attention. ` : ''}`
      + `The enemy holds ${r.enemy.length} place(s) outside the Heartland${r.enemy[0] ? ` (${r.enemy.map((e) => `${e.name}: ${STRONGHOLD_NAMES[e.stronghold as 0]}`).join(', ')})` : ''}. ${ripe && dig && 'node' in dig ? `${name(dig.node)} has gathered strength long enough: it waits only for this. ` : ''}A threat that people see coming, and can still tear down, is worth more than a surprise.`,
  };
}

function climax(r: Room): Plan {
  const attack = siege(r);
  if (!attack) {
    // No front, no town, or too early: the peak of this week has to be something else.
    return hunt(r, 'climax', 'The tension is there, but no town can be besieged fairly right now.') ?? rising(r);
  }
  const from = siegeSource(r.states, attack.node)!, town = r.towns.find((t) => t.id === attack.node)!;
  return {
    tension: 'climax', summary: `An army marches from ${name(from)} on ${town.name} (intensity ${attack.intensity}). A week to hold the town together.`,
    why: `The last days built up to this. ${town.name} is ${r.runaway?.id === town.id ? 'far ahead of every other town' : r.busiest.id === town.id ? 'where most people play' : 'the best stage for it'}, `
      + `and ${r.active} active players can take intensity ${attack.intensity}. ${percent(r.s.combat.wipeRate)} wipe rate says they are up to it.`,
    actions: [attack, quest(r, town.id, pick(r.rng, ['supply', 'clear'] as const)), rumor(r, 'siege', town.id, from)],
  };
}

function breather(r: Room): Plan {
  const at = r.neglected?.id ?? r.towns[0]?.id ?? 'dawnhold';
  return {
    tension: 'breather', summary: `A calm stretch. Good trade${r.neglected ? ` in ${name(at)}, which has been empty lately` : ` around ${name(at)}`}, and nothing on fire.`,
    why: `${r.rejected >= 2 ? 'The last proposals were turned down, so this one is gentle. ' : ''}${r.last === 'aftermath' ? 'The last siege is behind everyone. ' : ''}Without calm there is no storm: a few easy days make the next threat count.`,
    actions: [loot(at, 0.07, 3), rumor(r, r.neglected ? 'neglected' : 'breather', at)],
  };
}

const percent = (v: number): string => `${Math.round(v * 100)}%`;

function plan(r: Room): Plan {
  const [running] = r.s.sieges.active, over = r.s.sieges.recent.find((x) => r.s.gameDay - x.endedDay < GUARDRAILS.siegeCooldownDays);
  if (r.active === 0) return empty(r);
  if (running) return duringSiege(r, running);
  if (r.struggling) return relief(r);
  if (over) return afterSiege(r, over);
  if (r.rejected >= 2) return breather(r);
  if (r.bored) return r.last === 'rising' && siege(r) ? climax(r) : hunt(r, 'rising', `${r.s.combat.kills} kills and not a single death: this has become routine.`) ?? rising(r);
  switch (r.last) {
    case 'rising': return climax(r);
    case 'climax': case 'aftermath': return breather(r);
    default: return rising(r);
  }
}

/** As it is thought up. It knows the rules, so there should be nothing to remove; the tests hold it to that. */
export function draft(s: WorldTelemetrySnapshot, seed: string): DMDirective {
  const r = readRoom(s, seed), p = plan(r);
  const mood = `${r.active} active players in the last day, ${r.s.combat.kills} kills, ${r.s.combat.deaths} deaths, ${percent(r.s.combat.clearRate)} of the hard fights won.`;
  return { version: 1, summary: p.summary, tension: p.tension, reasoning: `${mood} ${p.why}`, actions: p.actions };
}
export const composeDirective = (s: WorldTelemetrySnapshot, seed: string): DMDirective => trimDirective(draft(s, seed), contextOf(s)).directive;

export function createMockProvider(): DmProvider {
  return { id: 'mock', model: null, unavailable: null, propose: (snapshot, { snapshotId }) => Promise.resolve(composeDirective(snapshot, snapshotId)) };
}
