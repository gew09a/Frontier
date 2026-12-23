import { z } from 'zod';
import { ENEMIES, holdDef, type EnemyId, type HoldStrength } from '@frontier/shared';
import type { HoldRecord, MarchRecord, WarChange } from '../world/war/types.ts';
import type { Sql } from './database.ts';
import { quarantine, sift } from './rows.ts';

/** The holds of the Host and the parties on the road, as rows. */
interface HoldRow { id: string; owner: 'host' | 'free'; strength: number; held: number; since: number; back_at: number | null; tries: number }
interface MarchRow { id: string; source: string; target: string; gone: number; strength: number; men: unknown }
const men = z.array(z.string().max(64)).min(1).max(60);

function marchProblem(r: MarchRow): string | null {
  if (!holdDef(r.source) || !holdDef(r.target)) return `there is no hold called ${holdDef(r.source) ? r.target : r.source}`;
  const list = men.safeParse(r.men);
  if (!list.success) return `men: ${list.error.issues[0]?.message ?? 'not valid'}`.slice(0, 300);
  const nobody = list.data.find((m) => !Object.hasOwn(ENEMIES, m));
  return nobody === undefined ? null : `men: nobody is called ${nobody}`.slice(0, 300);
}

export async function readWar(sql: Sql, log: (line: string) => void): Promise<WarChange> {
  const holds = sift((await sql<HoldRow>('select id, owner, strength, held, since, back_at, tries from war_holds order by id')).rows, (r) => (holdDef(r.id) ? null : 'there is no such hold any more'));
  await quarantine(sql, 'war_holds', holds.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  const marches = sift((await sql<MarchRow>('select id, source, target, gone, strength, men from war_marches order by id')).rows, marchProblem);
  await quarantine(sql, 'war_marches', marches.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  return {
    holds: holds.good.map((r): HoldRecord => ({ id: r.id, owner: r.owner, strength: r.strength as HoldStrength, held: r.held, since: r.since, backAt: r.back_at, tries: r.tries })),
    marches: marches.good.map((r): MarchRecord => ({ id: r.id, from: r.source, to: r.target, s: r.gone, strength: r.strength, men: r.men as EnemyId[] })),
  };
}

/** Runs inside the transaction that also stores the world. */
export async function writeWar(sql: Sql, c: WarChange): Promise<void> {
  if (c.holds.length > 0) {
    await sql(
      `insert into war_holds (id, owner, strength, held, since, back_at, tries)
       select id, owner, strength, held, since, "backAt", tries from jsonb_to_recordset($1::jsonb) as h(id text, owner text, strength smallint, held double precision, since double precision, "backAt" double precision, tries integer)
       on conflict (id) do update set owner = excluded.owner, strength = excluded.strength, held = excluded.held, since = excluded.since, back_at = excluded.back_at, tries = excluded.tries, updated_at = now()`, [JSON.stringify(c.holds)]);
  }
  if (!c.marches) return;
  await sql('delete from war_marches where not (id = any($1::text[]))', [c.marches.map((m) => m.id)]);
  if (c.marches.length > 0) {
    await sql(
      `insert into war_marches (id, source, target, gone, strength, men)
       select id, "from", "to", s, strength, men from jsonb_to_recordset($1::jsonb) as m(id text, "from" text, "to" text, s double precision, strength smallint, men jsonb)
       on conflict (id) do update set gone = excluded.gone, strength = excluded.strength, men = excluded.men`, [JSON.stringify(c.marches)]);
  }
}
