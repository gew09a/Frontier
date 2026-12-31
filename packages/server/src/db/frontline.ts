import type { Goods } from '@frontier/shared';
import { z } from 'zod';
import { AWAY, HALL, READ_AGAIN, dayOf, weekOf } from '@frontier/shared/frontline';
import type { Convoy, LandState, NodeId, NodeState, WarState } from '@frontier/shared/frontline';
import type { FrontChange, FrontPerson, FrontSaved } from '../world/frontline/types.ts';
import type { Sql } from './database.ts';
import { quarantine, sift } from './rows.ts';

/** The second world's war as rows (migrations/frontline). What the war itself makes of a state is its own business; here only its shape is checked. */
const num = z.number().finite(), goods = z.record(z.string().max(32), num), share = z.record(z.string().max(32), num);
const nodeState = z.object({
  phase: z.enum(['enemy', 'contested', 'staging', 'front', 'pacified']), since: num, until: num.nullable(), weak: num, captain: z.enum(['hidden', 'out', 'dead']), alert: num, garrison: num, growth: z.number().int().min(0).max(3), goods, plots: share,
}).loose();
/** Whether there is such a node the war decides, by its plan: a land may be missing for a while. */
const nodeId = z.string().max(40).regex(/^[a-z][a-z0-9_]*\.\d{1,2}$/);
const landState = z.object({ alert: num.min(0).max(100), wonAt: num.nullable() }).loose();
const convoy = z.object({ id: z.number().int(), kind: z.enum(['pioneers', 'supply', 'raiders', 'warband', 'siege']), from: nodeId, to: nodeId, via: z.array(nodeId).max(40), at: num, mps: num, count: num, load: goods, halted: z.boolean() }).loose();
const outpost = z.object({ by: z.enum(['ours', 'theirs']).nullable(), at: num, men: num.min(0).max(1000), built: num.min(0).max(4), stuff: num, heat: num }).loose();
const why = (r: { success: boolean; error?: z.ZodError }): string | null => (r.success ? null : (r.error?.issues[0]?.message ?? 'not valid').slice(0, 300));

/** Null: nothing has been saved yet, the war begins. */
export async function readFront(sql: Sql, log: (line: string) => void): Promise<FrontSaved | null> {
  const land = (await sql<{ budget: WarState['budget']; now: number; next: number; more: Record<string, unknown> }>('select budget, now, next, more from front_land')).rows[0];
  if (!land) return null;
  const nodes = sift((await sql<{ id: NodeId; state: unknown }>('select id, state from front_nodes order by id')).rows, (r) => why(nodeState.safeParse(r.state)));
  await quarantine(sql, 'front_nodes', nodes.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  const convoys = sift((await sql<{ id: number; state: unknown }>('select id, state from front_convoys order by id')).rows, (r) => why(convoy.safeParse(r.state)));
  await quarantine(sql, 'front_convoys', convoys.bad.map((b) => ({ key: String(b.row.id), problem: b.problem })), null, log);
  const lands = sift((await sql<{ id: string; state: unknown }>('select id, state from front_lands order by id')).rows, (r) => why(landState.safeParse(r.state)));
  await quarantine(sql, 'front_lands', lands.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  const trouble = (await sql<{ state: unknown }>('select state from front_trouble')).rows[0]?.state;
  const caches = (await sql<{ character: string; place: string; week: number }>('select character_id as character, place, week from front_caches where week >= $1', [weekOf(Date.now()) - 1])).rows;
  const orders = (await sql<{ state: unknown }>('select state from front_orders order by at desc limit 100')).rows.map((r) => r.state);
  const halls = (await sql<{ state: unknown }>('select state from front_halls')).rows[0]?.state;
  const net = (await sql<{ net: string; state: object }>('select net, state from front_net')).rows[0];
  // One that cannot be read is missing, and then the front begins anew: there is no net with holes in it.
  const posts = net ? sift((await sql<{ id: string; state: unknown }>('select id, state from front_outposts')).rows, (r) => why(outpost.safeParse(r.state))) : null;
  if (posts) await quarantine(sql, 'front_outposts', posts.bad.map((b) => ({ key: b.row.id, problem: b.problem })), null, log);
  const about = (await sql<{ character: string; day: number }>('select character_id as character, day from front_about where day > $1', [dayOf(Date.now()) - HALL.days])).rows;
  const book = (await sql<{ at: number; node: NodeId | null; kind: string; text: string }>("select extract(epoch from at)::float8 * 1000 as at, node, kind, text from front_history where kind = any($1::text[]) and at > now() - make_interval(days => $2) order by id desc limit $3", [READ_AGAIN, AWAY.days, AWAY.keep])).rows.reverse();
  return { book, ...(trouble ? { trouble } : {}), ...(halls ? { halls } : {}), ...(net && posts ? { outposts: { ...net.state, key: net.net, posts: Object.fromEntries(posts.good.map((r) => [r.id, r.state])) } } : {}), about, caches, orders, lands: Object.fromEntries(lands.good.map((r) => [r.id, r.state as LandState])), nodes: Object.fromEntries(nodes.good.map((r) => [r.id, r.state as NodeState])), convoys: convoys.good.map((r) => r.state as Convoy), budget: land.budget, now: land.now, next: land.next, more: land.more };
}

/** Runs inside the transaction that also stores the world. */
export async function writeFront(sql: Sql, c: FrontChange): Promise<void> {
  const nodes = Object.entries(c.nodes ?? {}).map(([id, state]) => ({ id, state }));
  if (nodes.length > 0) await sql('insert into front_nodes (id, state) select id, state from jsonb_to_recordset($1::jsonb) as n(id text, state jsonb) on conflict (id) do update set state = excluded.state, updated_at = now()', [JSON.stringify(nodes)]);
  if (c.convoys) {
    await sql('delete from front_convoys where not (id = any($1::integer[]))', [c.convoys.map((v) => v.id)]);
    if (c.convoys.length > 0) await sql('insert into front_convoys (id, state) select id, state from jsonb_to_recordset($1::jsonb) as v(id integer, state jsonb) on conflict (id) do update set state = excluded.state', [JSON.stringify(c.convoys.map((state) => ({ id: state.id, state })))]);
  }
  await sql(
    `insert into front_land (budget, now, next, more) values ($1, $2, $3, $4)
     on conflict (id) do update set budget = excluded.budget, now = excluded.now, next = excluded.next, more = excluded.more`, [JSON.stringify(c.budget), c.now, c.next, JSON.stringify(c.more ?? {})]);
  await sql('insert into front_lands (id, state) select id, state from jsonb_to_recordset($1::jsonb) as l(id text, state jsonb) on conflict (id) do update set state = excluded.state', [JSON.stringify(Object.entries(c.lands).map(([id, state]) => ({ id, state })))]);
  // One row for two who write to it: each brings its own words, and leaves the other's.
  if (c.trouble || c.council) await sql('insert into front_trouble (state) values ($1) on conflict (id) do update set state = front_trouble.state || excluded.state', [JSON.stringify({ ...c.trouble, ...(c.council ? { council: c.council } : {}) })]);
  // The same order may be in the list twice, once as it was and once as it is.
  const orders = [...new Map((c.orders ?? []).map((o) => [o.id, o])).values()];
  if (orders.length) await sql("insert into front_orders (id, at, status, state) select id, to_timestamp((state ->> 'at')::float8 / 1000), state ->> 'status', state from jsonb_to_recordset($1::jsonb) as o(id uuid, state jsonb) on conflict (id) do update set status = excluded.status, state = excluded.state, updated_at = now()", [JSON.stringify(orders.map((state) => ({ id: state.id, state })))]);
  if (c.halls) await sql('insert into front_halls (state) values ($1) on conflict (id) do update set state = excluded.state', [JSON.stringify(c.halls)]);
  if (c.outposts) {
    const { key, anew, rest, posts } = c.outposts, rows = Object.entries(posts).map(([id, state]) => ({ id, state })); if (anew) await sql('delete from front_outposts');
    if (rows.length) await sql('insert into front_outposts (id, state) select id, state from jsonb_to_recordset($1::jsonb) as o(id text, state jsonb) on conflict (id) do update set state = excluded.state, updated_at = now()', [JSON.stringify(rows)]);
    await sql('insert into front_net (net, state) values ($1, $2) on conflict (id) do update set net = excluded.net, state = excluded.state', [key, JSON.stringify(rest)]);
  }
  // One who has been seen on two days since the last time it could be written is in the list twice: the later day counts.
  if (c.about?.length) await sql('insert into front_about (character_id, day) select a.character_id, a.day from jsonb_to_recordset($1::jsonb) as a(character_id uuid, day integer) join characters c on c.id = a.character_id on conflict (character_id) do update set day = excluded.day', [JSON.stringify([...new Map(c.about.map((a) => [a.character, a.day]))].map(([character_id, day]) => ({ character_id, day })))]);
  // Written without the character: one who has been deleted meanwhile must not hold up the war.
  if (c.caches?.length) await sql('insert into front_caches (character_id, place, week) select k.character_id, k.place, k.week from jsonb_to_recordset($1::jsonb) as k(character_id uuid, place text, week integer) join characters c on c.id = k.character_id on conflict (character_id, place) do update set week = excluded.week', [JSON.stringify([...new Map(c.caches.map((k) => [`${k.character} ${k.place}`, k])).values()].map((k) => ({ character_id: k.character, place: k.place, week: k.week })))]);
  if (c.history?.length) await sql('insert into front_history (node, kind, text) select node, kind, text from jsonb_to_recordset($1::jsonb) as h(node text, kind text, text text)', [JSON.stringify(c.history)]);
}

/** What a character is in this war: what he has done, what he has learned and what he has woken. Read and written with him, in his own transaction. */
const mastery = z.record(z.string().max(80), num);
/** What came out of a share lies beside what he knows, under this and its name: his goods have no room to say so (InventoryState.kept). */
const KEPT = 'kept:';
export async function readFrontPerson(sql: Sql, characterId: string): Promise<{ front: FrontPerson; kept: Record<string, number> }> {
  const r = (await sql<{ did: unknown; learned: string[] | null; mastery: unknown }>('select did, learned, mastery from front_people where character_id = $1', [characterId])).rows[0], m = mastery.safeParse(r?.mastery ?? {}), did = mastery.safeParse(r?.did ?? {});
  const all = Object.entries(m.success ? m.data : {});
  return { front: { did: did.success ? did.data : {}, learned: r ? r.learned : [], mastery: Object.fromEntries(all.filter(([k]) => !k.startsWith(KEPT))) }, kept: Object.fromEntries(all.flatMap(([k, n]) => (k.startsWith(KEPT) && Number.isSafeInteger(n) && n > 0 ? [[k.slice(KEPT.length), n]] : []))) };
}
export async function writeFrontPerson(sql: Sql, characterId: string, p: FrontPerson, kept: Goods = {}): Promise<void> {
  await sql('insert into front_people (character_id, did, learned, mastery) values ($1, $2, $3, $4) on conflict (character_id) do update set did = excluded.did, learned = excluded.learned, mastery = excluded.mastery', [characterId, JSON.stringify(p.did), p.learned === null ? null : [...p.learned], JSON.stringify({ ...p.mastery, ...Object.fromEntries(Object.entries(kept).map(([id, n]) => [KEPT + id, n])) })]);
}
