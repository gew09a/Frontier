import {
  BOSS_CAMP, ENEMIES, bossPost, SIEGE_DAYS, isAtFloor, pressurePerDay, stageEndsAt, townDamage,
  type NodeId, type ServerMsg, type WireModifier, type WireNode, type WireSiege,
} from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { LivingWorld } from './living.ts';
import { defenders, effortToday, isRunning, pushedBy, siegeAt, type Siege } from './siegeState.ts';

/** What clients are told about sieges, and when. */

/** The meter creeps all the time; nobody needs to hear about it more often than this. */
const TELL_EVERY_MS = 1000;
/** The clock runs on by itself on the client. This only corrects it. */
const REMIND_EVERY_MS = 15_000;
const HOUR = 3_600_000;

const round = (v: number, step: number): number => Math.round(v / step) * step;
const tidy = (v: number, digits: number): number => Number(v.toFixed(digits));

export const damageOf = (w: LivingWorld, id: NodeId): WireNode['damage'] => townDamage(siegeAt(w, id)?.record ?? null);

function bossOf(w: LivingWorld, s: Siege): WireSiege['boss'] {
  if (!s.record.bossSpawned) return null;
  const { name } = ENEMIES.worldboss, { nodeId: node } = s.record;
  const slot = w.zone.slots.find((o) => o.spawn.camp === BOSS_CAMP && o.spawn.node === node);
  const e = slot && slot.entityId !== null ? w.zone.enemies.get(slot.entityId) : undefined;
  if (e && e.state !== 'dead' && isRunning(s)) return { name, alive: true, hp: tidy(e.hp / e.stats.maxHp, 2), x: round(e.move.x, 1), z: round(e.move.z, 1) };
  // On his way, or beaten, or gone home because the siege is decided.
  const alive = isRunning(s) && !s.record.bossKilled, post = bossPost(node, s.record.fromNodeId);
  return { name, alive, hp: alive ? 1 : 0, x: round(post.x, 1), z: round(post.z, 1) };
}

export function wireSiege(w: LivingWorld, s: Siege): WireSiege {
  const r = s.record, all = { kills: 0, quests: 0, boss: 0 };
  for (const c of s.tally.values()) { all.kills += c.kills; all.quests += c.quests; all.boss += c.boss; }
  const drift = isAtFloor(r) ? 0 : -pressurePerDay(r, defenders(w)) * (HOUR / w.dayMs);
  return {
    id: r.id, node: r.nodeId, from: r.fromNodeId, stage: r.stage, meter: tidy(r.meter, 1), intensity: r.intensity, days: tidy(r.days, 3), totalDays: SIEGE_DAYS,
    nextStageMs: Math.max(0, Math.round((stageEndsAt(r) - r.days) * w.dayMs)), driftPerHour: tidy(drift, 2), boss: bossOf(w, s), outcome: r.outcome,
    contributed: { kills: tidy(all.kills, 2), quests: tidy(all.quests, 2), boss: tidy(all.boss, 2), mine: 0, today: 0 },
  };
}

const wireModifiers = (w: LivingWorld): WireModifier[] => w.war.modifiers.flatMap((m) => (m.kind === 'boss' || m.kind === 'patrol' ? [] : { id: m.id, node: m.node, kind: m.kind, label: m.payload.label, untilDay: tidy(m.untilDay, 3) }));

/** Decides once per tick whether there is news. Quiet unless something visible has changed. */
export function runSiegeNews(w: LivingWorld): void {
  const { war, zone } = w;
  if (war.tell === null || (war.tell === 'soon' && zone.now < war.tellAt)) return;
  const shared = { sieges: war.sieges.map((s) => wireSiege(w, s)), modifiers: wireModifiers(w) };
  // Time passes for everyone alike; by itself it is no news.
  const key = JSON.stringify(shared, (k, v: unknown) => (k === 'days' || k === 'nextStageMs' ? undefined : v));
  const due = zone.now >= war.tellAt + REMIND_EVERY_MS - TELL_EVERY_MS && war.sieges.length > 0;
  war.tell = null;
  if (key === war.told && !due) return;
  war.told = key;
  war.tellAt = zone.now + TELL_EVERY_MS;
  war.shared = shared;
  war.fresh = true;
}

/** The message for one player: the same for all, except for what they have done themselves. */
export function siegesFor(w: LivingWorld, p: PlayerEntity): ServerMsg {
  const { shared } = w.war;
  return { t: 'sieges', modifiers: shared.modifiers, sieges: shared.sieges.map((s, i) => { const mine = w.war.sieges[i]; return mine?.record.id === s.id ? { ...s, contributed: { ...s.contributed, mine: tidy(pushedBy(mine, p), 2), today: tidy(effortToday(w, mine, p), 2) } } : s; }) };
}

/** For someone who has just arrived. */
export function wholeWar(w: LivingWorld, p: PlayerEntity): ServerMsg {
  w.war.shared = { sieges: w.war.sieges.map((s) => wireSiege(w, s)), modifiers: wireModifiers(w) };
  return siegesFor(w, p);
}

/** The same in plain numbers, for dashboards. */
export function siegeOverview(w: LivingWorld) {
  return {
    day: w.day, dayMs: w.dayMs, defenders: defenders(w),
    sieges: w.war.sieges.map((s) => ({ ...s.record, wire: wireSiege(w, s), contributors: s.tally.size, openQuests: s.quests.filter((q) => q.open).map((q) => ({ id: q.def.id, kind: q.def.kind, name: q.def.name, source: q.source })) })),
    modifiers: w.war.modifiers,
  };
}
