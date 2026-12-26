import { RARITIES, type Rarity } from '@frontier/shared';
import type { TradedHalf, TradeRecord } from '@frontier/shared/admin';
import { z } from 'zod';
import type { Database, Sql } from './database.ts';
import type { Page } from './directives.ts';

/** A trade as the simulation hands it over. When it was is decided by the database. */
export type NewTrade = Omit<TradeRecord, 'at' | 'own'>;

const n = z.number().int().min(0), text = z.string().max(2000);
const half: z.ZodType<TradedHalf> = z.object({
  character: text, name: text, level: n, coins: n, worth: n, goods: z.record(z.string(), n),
  items: z.array(z.object({ uid: text, name: text, rarity: z.enum(RARITIES as [Rarity, ...Rarity[]]), ilvl: z.number().min(0) })),
});

export interface TradeRows {
  /** Newest first. */
  list(page: Page): Promise<TradeRecord[]>;
}

/** Belongs into the transaction that writes both bags. The same trade once more is not a second one. */
export async function writeTrades(sql: Sql, trades: readonly NewTrade[]): Promise<void> {
  if (trades.length === 0) return;
  await sql(
    `insert into trades (id, zone, a_character, b_character, a, b)
     select t.id, t.zone, (t.a ->> 'character')::uuid, (t.b ->> 'character')::uuid, t.a, t.b from jsonb_to_recordset($1::jsonb) as t(id uuid, zone text, a jsonb, b jsonb)
     on conflict (id) do nothing`, [JSON.stringify(trades)]);
}

export function createTradeRows(db: Database, log: (line: string) => void): TradeRows {
  return {
    async list({ limit, before }) {
      const { rows } = await db.query<Omit<TradeRecord, 'at'> & { at: Date }>(
        `select t.id, t.at, t.zone, t.a, t.b, coalesce(x.account_id = y.account_id, false) as own
         from trades t left join characters x on x.id = t.a_character left join characters y on y.id = t.b_character
         where $1::timestamptz is null or t.at < $1 order by t.at desc fetch first $2 rows with ties`, [before ?? null, limit]);
      // Whatever does not look like a trade is left where it is, and out of the list: nobody plays with it.
      return rows.flatMap((r) => {
        const a = half.safeParse(r.a), b = half.safeParse(r.b);
        if (!a.success || !b.success) { log(`trade ${r.id} cannot be read`); return []; }
        return [{ ...r, a: a.data, b: b.data, at: r.at.toISOString() }];
      });
    },
  };
}
