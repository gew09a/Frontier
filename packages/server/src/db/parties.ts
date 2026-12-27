import type { ClassId } from '@frontier/shared';
import type { Database } from './database.ts';

/** A party as it stands when the server says goodbye: character ids, in the order they have come. */
export interface LeftParty { leader: string; members: readonly string[] }
/** The same, as the next server finds it. */
export interface KeptParty { leader: string; members: { who: string; name: string; classId: ClassId; level: number }[]; /** So long it still counts. */ leftMs: number }

export interface PartyRows {
  /** Instead of whatever was there. `keepMs`: so long from now. */
  keep(parties: readonly LeftParty[], keepMs: number): Promise<void>;
  /** Those that still count. They are gone from the table with it: a server that is killed later on must not leave old ones behind. */
  take(): Promise<KeptParty[]>;
}

export function createPartyRows(db: Database): PartyRows {
  return {
    keep: (parties, keepMs) => db.tx(async (sql) => {
      await sql('delete from parties_kept');
      const rows = parties.flatMap((p, party) => p.members.map((who, place) => ({ who, party, place, leads: who === p.leader })));
      if (rows.length > 0) await sql(
        `insert into parties_kept (character_id, party, leads, place, until)
         select c.id, r.party, r.leads, r.place, now() + $2 * interval '1 millisecond' from jsonb_to_recordset($1::jsonb) as r(who uuid, party integer, leads boolean, place smallint) join characters c on c.id = r.who`,
        [JSON.stringify(rows), keepMs]);
    }),
    take: () => db.tx(async (sql) => {
      const { rows } = await sql<{ party: number; who: string; leads: boolean; name: string; classId: ClassId; level: number; leftMs: number }>(
        `with gone as (delete from parties_kept returning *)
         select g.party, g.character_id as who, g.leads, c.name, c.class_id as "classId", c.level, (extract(epoch from g.until - now()) * 1000)::float8 as "leftMs"
         from gone g join characters c on c.id = g.character_id where g.until > now() order by g.party, g.place`);
      const out = new Map<number, KeptParty>();
      for (const { party, leads, leftMs, ...m } of rows) { const p = out.get(party) ?? { leader: m.who, members: [], leftMs }; if (leads) p.leader = m.who; p.members.push(m); out.set(party, p); }
      // Of two one may have been deleted meanwhile.
      return [...out.values()].filter((p) => p.members.length > 1);
    }),
  };
}
