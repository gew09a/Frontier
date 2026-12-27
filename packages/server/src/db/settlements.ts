import { z } from 'zod';
import { REGION_IDS, type RegionId } from '@frontier/shared';
import { BUILDING_IDS, TRACK_IDS, type BuildingId, type SettlementState, type Stage, type Track } from '@frontier/shared/settlements';
import type { DeedRecord, FolkRecord, TownChange } from '../world/settlements/types.ts';
import type { Sql } from './database.ts';
import { quarantine, sift } from './rows.ts';

/** Settlements as rows. What is stored as JSON is checked when it is read, like everything else (see rows.ts). */

const building = z.enum(BUILDING_IDS as [BuildingId, ...BuildingId[]]), track = z.enum(TRACK_IDS as [Track, ...Track[]]), lot = z.string().min(1).max(12);
const ms = z.number().min(0).max(1e15), who = z.object({ id: z.string().min(1).max(64), name: z.string().min(1).max(64) }), text = z.string().max(400);
const spot = z.object({ x: z.number().min(-1e5).max(1e5), z: z.number().min(-1e5).max(1e5) });
/** What is in `settlements.state`: everything that has no column of its own. */
const rest = z.object({
  peak: z.number().int().min(0).max(7), pulse: z.number().min(0).max(1e9), founder: who.nullable(), foundedAt: ms,
  steward: who.extend({ since: ms, seenAt: ms }).nullable(), helpers: z.array(who).max(10), tax: z.number().min(0).max(100), owed: z.number().min(0).max(1e6),
  built: z.array(z.object({ kind: building, lot, shut: z.boolean().optional(), harmed: z.boolean().optional() })).max(60),
  works: z.array(z.object({ kind: building, lot, left: ms, whole: ms })).max(20),
  policy: z.partialRecord(track, z.number().int().min(0).max(3)), study: z.object({ track, left: ms, whole: ms }).nullable(),
  news: z.array(z.object({ at: ms, text })).max(60),
  lay: z.record(lot, z.tuple([z.number().min(-1e5).max(1e5), z.number().min(-1e5).max(1e5)])).optional(),
});
const task = z.object({
  id: z.string().min(1).max(100), town: z.string().min(1).max(64), kind: z.enum(['cull', 'hunt', 'scout', 'deliver', 'patrol']), title: text, text, need: z.number().int().min(1).max(100),
  spots: z.array(spot).max(12), to: z.string().max(64).optional(), pay: z.number().min(0).max(1e7), level: z.number().min(1).max(200),
});
const tasks = z.array(z.object({ task, have: z.number().int().min(0).max(100) })).max(20), done = z.record(z.string(), ms);

const wrong = (r: { success: boolean; error?: z.ZodError | undefined }): string | null => { const i = r.error?.issues[0]; return r.success ? null : `${i?.path.join('.') || 'value'}: ${i?.message ?? 'not valid'}`.slice(0, 300); };

interface Row { id: string; origin: 'site' | 'charter'; x: number; z: number; yaw: number; region: string; name: string; stage: number; xp: number; treasury: number; steward: string | null; state: z.infer<typeof rest>; /** The steward still exists. */ here: boolean; /** When the row was last written, ms. */ written: number }

/** A deleted character keeps their rows, like everything else of theirs (see characters.ts, `remove`), but counts for nothing here any more. */
const living = (row: string): string => `exists (select 1 from characters c where c.id = ${row}.character_id and c.deleted_at is null)`;

export async function readSettlements(sql: Sql, log: (line: string) => void): Promise<TownChange> {
  const towns = sift((await sql<Row>('select s.id, origin, x, z, yaw, region, s.name, stage, xp, treasury, steward, state, extract(epoch from s.updated_at)::double precision * 1000 as written, exists (select 1 from characters c where c.id = s.steward and c.deleted_at is null) as here from settlements s order by s.id')).rows,
    (r) => ((REGION_IDS as readonly string[]).includes(r.region) ? wrong(rest.safeParse(r.state)) : `region: there is no ${r.region}`));
  // What its people have done there stays: whoever repairs the row and puts it back finds everything as it was.
  await quarantine(sql, 'settlements', towns.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  const deeds = (await sql<DeedRecord>('select settlement as town, character_id as "characterId", name, total, day, today from settlement_deeds d where ' + living('d'))).rows;
  const folk = sift((await sql<FolkRecord>('select character_id as "characterId", home, tasks, done from settlement_folk f where ' + living('f'))).rows, (r) => wrong(tasks.safeParse(r.tasks)) ?? wrong(done.safeParse(r.done)));
  await quarantine(sql, 'settlement_folk', folk.bad.map((b) => ({ key: b.row.characterId, problem: b.problem })), null, log);
  const alive = new Set((await sql<{ id: string }>('select id from characters where deleted_at is null and id::text in (select jsonb_array_elements(state -> \'helpers\') ->> \'id\' from settlements)')).rows.map((r) => r.id));
  return {
    gone: [], deeds, folk: folk.good, written: Object.fromEntries(towns.good.map((r) => [r.id, r.written])),
    towns: towns.good.map((r): SettlementState => {
      const s = rest.parse(r.state);
      return {
        id: r.id, origin: r.origin, x: r.x, z: r.z, yaw: r.yaw, region: r.region as RegionId, name: r.name, stage: r.stage as Stage, xp: r.xp, treasury: r.treasury,
        peak: s.peak as Stage, pulse: s.pulse, founder: s.founder, foundedAt: s.foundedAt, tax: s.tax, owed: s.owed, works: s.works, policy: s.policy, study: s.study, news: s.news, ...(s.lay ? { lay: s.lay } : {}),
        built: s.built.map(({ kind, lot: at, shut, harmed }) => ({ kind, lot: at, ...(shut ? { shut } : {}), ...(harmed ? { harmed } : {}) })),
        // Deleted while no server was running, or by hand.
        steward: r.here ? s.steward : null, helpers: s.helpers.filter((h) => alive.has(h.id)),
      };
    }),
  };
}

const toRow = (s: SettlementState): Omit<Row, 'here' | 'written'> => {
  const { id, origin, x, z: at, yaw, region, name, stage, xp, treasury, keeps: _, ...state } = s;
  // Players of the sandbox have no id in the database. They never get here, but a wrong one would stop the save.
  return { id, origin, x, z: at, yaw, region, name, stage, xp, treasury, steward: UUID.test(s.steward?.id ?? '') ? s.steward!.id : null, state: state as Row['state'] };
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Runs inside the transaction that also stores the world and the characters. */
export async function writeSettlements(sql: Sql, c: TownChange): Promise<void> {
  if (c.gone.length > 0) {
    await sql('delete from settlements where id = any($1::text[])', [c.gone]);
    await sql('delete from settlement_deeds where settlement = any($1::text[])', [c.gone]);
    await sql('update settlement_folk set home = null where home = any($1::text[])', [c.gone]);
  }
  if (c.towns.length > 0) {
    await sql(
      `insert into settlements (id, origin, x, z, yaw, region, name, stage, xp, treasury, steward, state)
       select * from jsonb_to_recordset($1::jsonb) as s(id text, origin text, x double precision, z double precision, yaw double precision, region text, name text, stage smallint, xp double precision, treasury double precision, steward uuid, state jsonb)
       on conflict (id) do update set name = excluded.name, stage = excluded.stage, xp = excluded.xp, treasury = excluded.treasury, steward = excluded.steward, state = excluded.state, updated_at = now()`, [JSON.stringify(c.towns.map(toRow))]);
  }
  if (c.deeds.length > 0) {
    await sql(
      `insert into settlement_deeds (settlement, character_id, name, total, day, today)
       select town, "characterId", name, total, day, today from jsonb_to_recordset($1::jsonb) as d(town text, "characterId" uuid, name text, total double precision, day integer, today double precision)
       where exists (select 1 from characters where characters.id = "characterId" and deleted_at is null)
       on conflict (settlement, character_id) do update set name = excluded.name, total = excluded.total, day = excluded.day, today = excluded.today, updated_at = now()`, [JSON.stringify(c.deeds)]);
  }
  if (c.folk.length > 0) {
    await sql(
      `insert into settlement_folk (character_id, home, tasks, done)
       select "characterId", home, tasks, done from jsonb_to_recordset($1::jsonb) as f("characterId" uuid, home text, tasks jsonb, done jsonb)
       where exists (select 1 from characters where characters.id = "characterId" and deleted_at is null)
       on conflict (character_id) do update set home = excluded.home, tasks = excluded.tasks, done = excluded.done, updated_at = now()`, [JSON.stringify(c.folk)]);
  }
}
