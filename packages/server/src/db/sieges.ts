import type { NodeId, QuestDef, SiegeOutcome, SiegeStage } from '@frontier/shared';
import type { ContributionRecord, HistoryRecord, ModifierRecord, RewardRecord, SiegeQuestRecord, SiegeRecord } from '../world/types.ts';
import type { Sql } from './database.ts';
import { writeDecisions, type DecisionRecord } from './directives.ts';
import { effectProblem, quarantine, questProblem, sift } from './rows.ts';

/** Sieges, their quests and contributions, modifiers, waiting rewards and the audit log, as rows. Directives are in directives.ts. */

/** Everything besides nodes and clocks that one moment of the world may consist of. */
export interface SiegeChanges {
  sieges: readonly SiegeRecord[];
  siegeQuests: readonly SiegeQuestRecord[];
  contributions: readonly ContributionRecord[];
  /** The complete list, or undefined when nothing about it changed. */
  modifiers: readonly ModifierRecord[] | undefined;
  rewards: readonly RewardRecord[];
  history: readonly HistoryRecord[];
  audits: readonly AuditRecord[];
  /** Approved directives whose consequences are part of this moment. */
  decisions: readonly DecisionRecord[];
}

/** One request to the admin API, whether it was granted or not. */
export interface AuditRecord {
  id: string;
  /** Date.now(). */
  at: number;
  actor: string;
  address: string;
  action: string;
  /** What it was about: the id of a siege or a directive, or a town. */
  target: string | null;
  request: unknown;
  ok: boolean;
  before: unknown;
  after: unknown;
  message: string | null;
}

interface SiegeRow {
  id: string; node: NodeId; from_node: NodeId; stage: SiegeStage; meter: number; intensity: 1 | 2 | 3; days: number; boss_spawned: boolean; boss_killed: boolean;
  outcome: SiegeOutcome | null; resolved_at_days: number | null; declared_by: string; started_day: number; ended_day: number | null; pushed: number; cut_off: boolean;
}

/** Whatever is still going on. What is over stays in the tables, for the record. */
export async function readSieges(sql: Sql, log: (line: string) => void): Promise<Pick<SiegeChanges, 'sieges' | 'siegeQuests' | 'contributions'> & { modifiers: ModifierRecord[] }> {
  const running = 'select id from sieges where ended_day is null';
  const sieges = await sql<SiegeRow>(`select id, node, from_node, stage, meter, intensity, days, boss_spawned, boss_killed, outcome, resolved_at_days, declared_by, started_day, ended_day, pushed, cut_off
    from sieges where ended_day is null order by started_day, id`);
  const quests = sift((await sql<{ def: QuestDef; source: 'system' | 'dm'; open: boolean }>(`select def, source, open from siege_quests where siege_id in (${running}) order by created_at, id`)).rows, (q) => questProblem(q.def));
  // One bad row here would stop the world for everybody, at every start.
  await quarantine(sql, 'siege_quests', quests.bad.map((b) => ({ key: b.row.def.id, problem: b.problem })), null, log);
  const contributions = await sql<ContributionRecord>(`select siege_id as "siegeId", character_id as "characterId", kills, quests, boss, effort, day, today from siege_contributions where siege_id in (${running}) order by siege_id, character_id`);
  const modifiers = sift((await sql<ModifierRecord>('select id, node, kind, payload, until_day as "untilDay" from world_modifiers order by id')).rows, (m) => effectProblem(m.payload));
  await quarantine(sql, 'world_modifiers', modifiers.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  return {
    sieges: sieges.rows.map((s): SiegeRecord => ({
      id: s.id, nodeId: s.node, fromNodeId: s.from_node, stage: s.stage, meter: s.meter, intensity: s.intensity, days: s.days, bossSpawned: s.boss_spawned, bossKilled: s.boss_killed,
      outcome: s.outcome, resolvedAtDays: s.resolved_at_days, declaredBy: s.declared_by, startedDay: s.started_day, endedDay: s.ended_day, pushed: s.pushed, cutOff: s.cut_off,
    })),
    siegeQuests: quests.good, contributions: contributions.rows, modifiers: modifiers.good,
  };
}

/** Someone whose account was deleted in the meantime must not keep the whole world from being stored. */
const STILL_THERE = 'exists (select 1 from characters where characters.id = "characterId")';

/** Runs inside the transaction that also stores nodes and characters. Sieges first: everything else refers to them. */
export async function writeSieges(sql: Sql, c: SiegeChanges): Promise<void> {
  if (c.sieges.length > 0) {
    await sql(
      `insert into sieges as old (id, node, from_node, stage, meter, intensity, days, boss_spawned, boss_killed, outcome, resolved_at_days, declared_by, started_day, ended_day, pushed, cut_off, resolved_at, ended_at)
       select s.*, case when s.outcome is not null then now() end, case when s.ended_day is not null then now() end
       from jsonb_to_recordset($1::jsonb) as s(id text, node text, from_node text, stage text, meter double precision, intensity smallint, days double precision, boss_spawned boolean, boss_killed boolean,
         outcome text, resolved_at_days double precision, declared_by text, started_day double precision, ended_day double precision, pushed double precision, cut_off boolean)
       on conflict (id) do update set stage = excluded.stage, meter = excluded.meter, intensity = excluded.intensity, days = excluded.days, boss_spawned = excluded.boss_spawned, boss_killed = excluded.boss_killed,
         outcome = excluded.outcome, resolved_at_days = excluded.resolved_at_days, ended_day = excluded.ended_day, pushed = excluded.pushed, cut_off = excluded.cut_off, updated_at = now(),
         resolved_at = coalesce(old.resolved_at, excluded.resolved_at), ended_at = coalesce(old.ended_at, excluded.ended_at)`,
      // Decided ones first: the next siege of the same town may begin in the same moment.
      [JSON.stringify([...c.sieges].sort((a, b) => Number(b.outcome !== null) - Number(a.outcome !== null)).map((s): SiegeRow => ({
        id: s.id, node: s.nodeId, from_node: s.fromNodeId, stage: s.stage, meter: s.meter, intensity: s.intensity, days: s.days, boss_spawned: s.bossSpawned, boss_killed: s.bossKilled,
        outcome: s.outcome, resolved_at_days: s.resolvedAtDays, declared_by: s.declaredBy, started_day: s.startedDay, ended_day: s.endedDay, pushed: s.pushed, cut_off: s.cutOff,
      })))],
    );
  }
  if (c.siegeQuests.length > 0) {
    await sql(
      `insert into siege_quests (id, siege_id, source, def, open) select q.def ->> 'id', q.def ->> 'siegeId', q.source, q.def, q.open from jsonb_to_recordset($1::jsonb) as q(def jsonb, source text, open boolean)
       on conflict (id) do update set def = excluded.def, open = excluded.open`, [JSON.stringify(c.siegeQuests)]);
  }
  if (c.contributions.length > 0) {
    await sql(
      `insert into siege_contributions (siege_id, character_id, kills, quests, boss, effort, day, today)
       select "siegeId", "characterId", kills, quests, boss, effort, coalesce(day, 0), coalesce(today, 0)
       from jsonb_to_recordset($1::jsonb) as c("siegeId" text, "characterId" uuid, kills double precision, quests double precision, boss double precision, effort double precision, day integer, today double precision)
       where ${STILL_THERE}
       on conflict (siege_id, character_id) do update set kills = excluded.kills, quests = excluded.quests, boss = excluded.boss, effort = excluded.effort, day = excluded.day, today = excluded.today, updated_at = now()`, [JSON.stringify(c.contributions)]);
  }
  if (c.modifiers) {
    await sql('delete from world_modifiers where id <> all($1::text[])', [c.modifiers.map((m) => m.id)]);
    await sql(
      `insert into world_modifiers (id, node, kind, payload, until_day) select * from jsonb_to_recordset($1::jsonb) as m(id text, node text, kind text, payload jsonb, "untilDay" double precision)
       on conflict (id) do update set node = excluded.node, kind = excluded.kind, payload = excluded.payload, until_day = excluded.until_day`, [JSON.stringify(c.modifiers)]);
  }
  if (c.rewards.length > 0) {
    await sql(
      `insert into pending_rewards (id, character_id, siege_id, payload) select * from jsonb_to_recordset($1::jsonb) as r(id uuid, "characterId" uuid, "siegeId" text, payload jsonb) where ${STILL_THERE} on conflict (id) do nothing`,
      [JSON.stringify(c.rewards)]);
  }
  if (c.history.length > 0) {
    await sql(
      `insert into world_history (id, day, kind, node, siege_id, text) select * from jsonb_to_recordset($1::jsonb) as h(id uuid, day double precision, kind text, node text, "siegeId" text, text text) on conflict (id) do nothing`,
      [JSON.stringify(c.history)]);
  }
  await writeDecisions(sql, c.decisions);
  await writeAudits(sql, c.audits);
}

/** Also used on its own, for requests that do not touch the world. */
export async function writeAudits(sql: Sql, audits: readonly AuditRecord[]): Promise<void> {
  if (audits.length === 0) return;
  await sql(
    `insert into admin_audit (id, at, actor, address, action, target, request, ok, before, after, message)
     select a.id, to_timestamp(a.at / 1000), a.actor, a.address, a.action, a.target, a.request, a.ok, a.before, a.after, a.message
     from jsonb_to_recordset($1::jsonb) as a(id uuid, at double precision, actor text, address text, action text, target text, request jsonb, ok boolean, before jsonb, after jsonb, message text) on conflict (id) do nothing`,
    [JSON.stringify(audits)]);
}
