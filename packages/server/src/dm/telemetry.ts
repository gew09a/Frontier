import { randomUUID } from 'node:crypto';
import { NODES, NODE_IDS, neighbors, type NodeId, type NodeOwner, type SiegeOutcome } from '@frontier/shared';
import { worldTelemetrySchema, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import type { Database, Sql } from '../db/database.ts';
import type { SnapshotRow } from '../db/directives.ts';
import type { DmFacts } from '../world/dm/index.ts';

/**
 * What the dungeon master gets to see, made from the database alone. It consists of sums, places
 * its own earlier words, and what the game master wrote about them. Who the players are, what they are called and what they say to each
 * other is none of its business, so no query here selects it.
 */

const HOUR_MS = 3_600_000, DAY_MS = 24 * HOUR_MS;
/** How much of its own past the dungeon master is reminded of. */
const MEMORY = 10;
/** Game days for which a siege that is over still matters. */
const RECENT_DAYS = 14;

/**
 * How often a fight ends with a dead player, 0 to 1. Ten kills count as one fight won. The three
 * fights added for free keep a single early death from looking like a massacre.
 */
export const wipeRate = (kills: number, deaths: number): number => (deaths === 0 ? 0 : deaths / (deaths + kills / 10 + 3));

/** Share of the fights against elites, commanders and bosses that players won. Without any, nothing was lost. */
export const clearRate = (won: number, lost: number): number => (won + lost === 0 ? 1 : won / (won + lost));
const HARD: ReadonlySet<string> = new Set(['elite', 'champion', 'boss']);

/** A window is never shorter than a game day (or an hour, which is how fine the counters are): two proposals in a row should not find an empty world. */
export const windowStart = (now: number, last: Date | null, dayMs: number): Date => new Date(Math.min(last?.getTime() ?? 0, now - Math.max(HOUR_MS, Math.min(dayMs, DAY_MS))));

/** The world as it was at one single moment. */
const consistent = <T>(db: Database, read: (sql: Sql) => Promise<T>): Promise<T> => db.tx(async (sql) => {
  await sql('set transaction isolation level repeatable read, read only');
  return read(sql);
});

interface CounterRow { counter: string; node: string; detail: string; value: number }
const COUNTERS = `select counter, node, detail, sum(value) as value from world_counters where hour >= date_trunc('hour', $1::timestamptz, 'UTC') group by 1, 2, 3`;
const total = (rows: readonly CounterRow[], counter: string): number => rows.reduce((n, r) => (r.counter === counter ? n + r.value : n), 0);
const by = (rows: readonly CounterRow[], counter: string, key: 'node' | 'detail'): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const r of rows) if (r.counter === counter && r[key] !== '') out[r[key]] = (out[r[key]] ?? 0) + r.value;
  return out;
};
/** Summed over the details that count. */
const hard = (rows: readonly CounterRow[], counter: string): number => total(rows.filter((r) => HARD.has(r.detail)), counter);
const ACTIVE = 'select distinct character_id from active_characters where hour > now() - $1::interval';
/** By class, of everybody who was here in the last week. */
const CLASSES = `select class_id as class, count(*)::int as n, sum(level)::int as levels from characters where id in (${ACTIVE}) group by 1 order by 1`;
interface ClassRow { class: string; n: number; levels: number }
const averageLevel = (rows: readonly ClassRow[]): number => tidy(rows.reduce((n, c) => n + c.levels, 0) / Math.max(1, rows.reduce((n, c) => n + c.n, 0)));
/** On world_state.day, when a person approved it. */
const LAST_BOSS = `select max(decided_day) as day from dm_directives where status = 'APPROVED' and jsonb_path_exists(directive, '$.actions[*] ? (@.type == "spawn_world_boss")')`;
const tidy = (v: number, digits = 1): number => Number(v.toFixed(digits));

interface PastSiege { node: NodeId; stage: string; meter: number; outcome: SiegeOutcome | null; calledOff: boolean }
/** What came of a directive, in words, as far as that is known today. */
function outcomeOf(sieges: readonly PastSiege[]): string | null {
  if (sieges.length === 0) return null;
  return sieges.map((s) => {
    const where = `Siege of ${NODES[s.node].name}`;
    if (s.calledOff) return `${where}: called off.`;
    if (s.outcome === null) return `${where}: still going on (${s.stage}, meter ${Math.round(s.meter)}).`;
    return `${where}: ${{ victory: 'the players won', defeat: 'the town fell', stalemate: 'hardly anybody fought, and the army went home' }[s.outcome]} (final meter ${Math.round(s.meter)}).`;
  }).join(' ');
}

/** Throws if the result is not what the dungeon master may be shown. Nothing is stored here. */
export async function collectTelemetry(db: Database, dayMs: number, now = Date.now()): Promise<SnapshotRow> {
  return consistent(db, async (sql) => {
    // The window begins where the last one that led to a proposal ended.
    const last = (await sql<{ at: Date | null }>('select max(t.taken_at) as at from telemetry_snapshots t where exists (select 1 from dm_directives d where d.snapshot_id = t.id)')).rows[0]!.at;
    const since = windowStart(now, last, dayMs);
    const world = (await sql<{ day: number; online: number }>('select day, online from world_state')).rows[0]!;
    const nodes = (await sql<{ id: NodeId; owner: NodeOwner; tier: number; xp: number; stronghold: number; stronghold_growth: number; pressure: number; ruined: boolean }>('select id, owner, tier, xp, stronghold, stronghold_growth, pressure, ruined from nodes')).rows;
    const counters = (await sql<CounterRow>(COUNTERS, [since.toISOString()])).rows;
    const active24h = (await sql(ACTIVE, ['24 hours'])).count;
    const classes = (await sql<ClassRow>(CLASSES, ['7 days'])).rows;
    const effects = (await sql<{ node: NodeId | null; kind: string; affix: string | null; until: number }>(`select node, kind, payload ->> 'affix' as affix, until_day as until from world_modifiers where until_day > $1 order by id`, [world.day])).rows;
    const lastBossDay = (await sql<{ day: number | null }>(LAST_BOSS)).rows[0]!.day;
    const active7d = classes.reduce((n, c) => n + c.n, 0);
    const sieges = (await sql<{ node: NodeId; stage: string; meter: number; days: number; intensity: number; outcome: SiegeOutcome | null; ended: number | null }>(
      // As the guardrails count it: a siege is over when its aftermath is, and until then it "ended today".
      `select node, stage, meter, days, intensity, outcome, coalesce(ended_day, $1) as ended from sieges
       where (outcome is null and ended_day is null) or (outcome is not null and coalesce(ended_day, $1) >= $1 - ${RECENT_DAYS}) order by started_day desc, id`, [world.day])).rows;
    const past = (await sql<{ day: number; tension: string; summary: string; status: string; note: string | null; sieges: PastSiege[] }>(`select day, tension, summary, status, note, sieges from dm_history order by decided_at desc limit ${MEMORY}`)).rows;

    const traffic = by(counters, 'player_minutes', 'node'), kills = total(counters, 'kills'), deaths = total(counters, 'deaths');
    const row = new Map(nodes.map((n) => [n.id, n]));
    const snapshot: WorldTelemetrySnapshot = worldTelemetrySchema.parse({
      version: 1, takenAt: new Date(now).toISOString(), gameDay: tidy(world.day, 3),
      population: { online: world.online, active24h, active7d, avgLevel: averageLevel(classes), byClass: Object.fromEntries(classes.map((c) => [c.class, c.n])) },
      nodes: NODE_IDS.map((id) => {
        const n = row.get(id)!;
        return { id, name: NODES[id].name, kind: NODES[id].kind, owner: n.owner, tier: n.tier, xp: Math.round(n.xp), stronghold: n.stronghold, pressure: tidy(n.pressure), ruined: n.ruined, neighbors: neighbors(id), traffic: tidy(traffic[id] ?? 0), growth: tidy(n.stronghold_growth) };
      }),
      effects: effects.map((e) => ({ node: e.node, kind: e.kind, affix: e.affix, daysLeft: tidy(e.until - world.day, 2) })),
      lastBossDay: lastBossDay === null ? null : tidy(lastBossDay, 2),
      combat: { kills, deaths, wipeRate: tidy(wipeRate(kills, deaths), 3), clearRate: tidy(clearRate(hard(counters, 'kills'), hard(counters, 'fights_lost')), 3), bossKills: total(counters, 'boss_kills'), strongholdsRazed: total(counters, 'razes') },
      quests: { accepted: total(counters, 'quest_accepts'), completed: total(counters, 'quest_completions'), byKind: by(counters, 'quest_completions', 'detail') },
      sieges: {
        active: sieges.filter((s) => s.outcome === null).map(({ node, stage, meter, days, intensity }) => ({ node, stage, meter: tidy(meter), days: tidy(days, 2), intensity })),
        recent: sieges.filter((s) => s.outcome !== null).slice(0, 5).map((s) => ({ node: s.node, outcome: s.outcome, endedDay: tidy(s.ended!, 2), finalMeter: tidy(s.meter) })),
      },
      history: past.reverse().map((h) => ({ day: tidy(h.day, 2), tension: h.tension, summary: h.summary, status: h.status, outcome: outcomeOf(h.sieges), note: h.note })),
    });
    return { id: randomUUID(), since, snapshot };
  });
}

/** What the guardrails have to know and the simulation does not. Read again before every decision. */
export function readFacts(db: Database, dayMs: number, now = Date.now()): Promise<DmFacts> {
  return consistent(db, async (sql) => {
    // The period the last snapshot described, and everything after it.
    const last = (await sql<{ since: Date }>('select since from telemetry_snapshots order by taken_at desc limit 1')).rows[0]?.since ?? null;
    const counters = (await sql<CounterRow>(COUNTERS, [windowStart(now, last, dayMs).toISOString()])).rows;
    const activePlayers = (await sql(ACTIVE, ['24 hours'])).count;
    // Called off is not over: nobody had to fight.
    const recentSieges = (await sql<{ node: NodeId; endedDay: number }>(`select node, ended_day as "endedDay" from sieges, world_state where outcome is not null and ended_day >= day - ${RECENT_DAYS} order by ended_day`)).rows;
    const avgLevel = averageLevel((await sql<ClassRow>(CLASSES, ['7 days'])).rows), lastBossDay = (await sql<{ day: number | null }>(LAST_BOSS)).rows[0]!.day;
    return { activePlayers, wipeRate: wipeRate(total(counters, 'kills'), total(counters, 'deaths')), recentSieges, avgLevel, lastBossDay };
  });
}
