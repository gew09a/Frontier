import pg from 'pg';
import { questLogFrom, questRows, type QuestRow } from '../../packages/server/src/db/quests.ts';
import { belongingsFrom, type ItemRow } from '../../packages/server/src/db/state.ts';
import type { Held } from './loadServer.ts';

/** A database for one run, on whatever PostgreSQL the other tests use, and a look into it at the end. */
export async function createLoadDb(): Promise<{ url: string; name: string; drop(): Promise<void> }> {
  const local = (port: string | number): string => `postgres://frontier:frontier@127.0.0.1:${port}/postgres`;
  const places = [process.env.TEST_DATABASE_URL, local(process.env.POSTGRES_PORT || 5432), local(process.env.EMBEDDED_PG_PORT || 54329)].filter((x): x is string => !!x);
  for (const url of places) {
    const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
    try { await client.connect(); } catch { continue; }
    const name = `frontier_load_${process.pid}`;
    try { await client.query(`create database "${name}"`); } finally { await client.end(); }
    const mine = new URL(url);
    mine.pathname = `/${name}`;
    return {
      url: mine.href, name,
      async drop() {
        const c = new pg.Client({ connectionString: url });
        await c.connect();
        try { await c.query(`drop database if exists "${name}" with (force)`); } finally { await c.end(); }
      },
    };
  }
  throw new Error('No PostgreSQL found. Start one with `npm run db:up` (without Docker: `npm run db:up -- --embedded`), or set TEST_DATABASE_URL.');
}

const sorted = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** Every difference between what the server held in memory when it stopped and what the database has. */
export async function compareWithDb(url: string, held: readonly Held[]): Promise<{ differences: string[]; items: number; quests: number }> {
  const c = new pg.Client({ connectionString: url }), differences: string[] = [];
  let items = 0, quests = 0;
  await c.connect();
  try {
    for (const h of held) {
      const row = (await c.query<{ level: number; xp: number }>('select level, xp from characters where id = $1', [h.id])).rows[0];
      if (!row) { differences.push(`${h.name}: not in the database`); continue; }
      if (row.level !== h.level || row.xp !== h.xp) differences.push(`${h.name}: level ${h.level} with ${h.xp} xp in memory, ${row.level} with ${row.xp} stored`);
      const { inv, bank } = belongingsFrom((await c.query<ItemRow>('select uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, unique_id, location, bag_pos, gear_place from character_items where character_id = $1 order by bag_pos', [h.id])).rows);
      if (sorted({ bag: inv.bag, gear: inv.gear }) !== sorted({ bag: h.inv.bag, gear: h.inv.gear }) || sorted(bank) !== sorted(h.bank)) differences.push(`${h.name}: items differ`);
      const log = questLogFrom((await c.query<QuestRow>('select quest_id, status, def, progress, cooldown_until from character_quests where character_id = $1 order by accepted_at, quest_id', [h.id])).rows);
      // As rows on both sides: the wait of a quest that has been taken again is over, and is not stored (see questRows).
      const plain = (q: Held['quests']): Map<string, string> => new Map(questRows(q).map((r) => [r.quest_id, sorted(r)]));
      const stored = plain(log), real = plain(h.quests);
      for (const id of new Set([...stored.keys(), ...real.keys()])) if (stored.get(id) !== real.get(id)) differences.push(`${h.name}: quest ${id} is ${real.get(id)?.slice(0, 160) ?? 'gone'} in memory, ${stored.get(id)?.slice(0, 160) ?? 'missing'} stored`);
      items += h.bank.length + h.inv.bag.length + Object.values(h.inv.gear).filter(Boolean).length;
      quests += h.quests.active.length + Object.keys(h.quests.cooldowns).length;
    }
  } finally { await c.end(); }
  return { differences, items, quests };
}
