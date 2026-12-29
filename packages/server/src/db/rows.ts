import { z } from 'zod';
import { ENEMIES, ITEM_BASES, ITEM_SLOTS, NODE_IDS, RARITIES, UNIQUES, placesOf, type ItemInstance, type ItemSlot, type NodeId, type Rarity, type QuestDef } from '@frontier/shared';
import type { SiegeEarnings } from '../world/types.ts';
import type { Sql } from './database.ts';

/**
 * JSON columns are only as good as whoever wrote them, and the simulation trusts its data. So
 * everything that is stored as JSON is checked when it is read, before anybody plays with it.
 */
const node = z.enum(NODE_IDS as [NodeId, ...NodeId[]]);
const amount = z.number().min(0).max(1e9), count = z.number().int().min(1).max(100_000), text = z.string().max(2000);

const questDef = z.object({
  id: z.string().min(1), kind: z.enum(['cull', 'supply', 'reclaim', 'raid', 'siege_supply', 'siege_sabotage', 'siege_clear']), name: text.min(1), text, giver: node, node,
  objective: z.discriminatedUnion('t', [
    z.object({ t: z.literal('kill'), enemy: z.string().refine((e) => Object.hasOwn(ENEMIES, e), 'no such enemy').nullable(), count }),
    z.object({ t: z.literal('deliver'), from: node, to: node, count }),
    z.object({ t: z.literal('interact'), object: z.string().min(1), count }),
  ]),
  minLevel: z.number().int().min(1).max(100), rewards: z.object({ xp: amount, nodeXp: amount, item: z.boolean() }), siegeId: z.string().min(1).optional(),
});
const item = z.object({
  base: z.string().refine((b) => Object.hasOwn(ITEM_BASES, b), 'no such item'), name: text.min(1), slot: z.enum(ITEM_SLOTS as [ItemSlot, ...ItemSlot[]]), rarity: z.enum(RARITIES as [Rarity, ...Rarity[]]), ilvl: amount,
  req: z.number().int().min(1).max(100), look: z.string().regex(/^[a-z0-9]+\/[a-z0-9_]+\/[a-z0-9_]+$/, 'not a look'), bind: z.enum(['none', 'equip', 'pickup']),
  unique_id: z.string().refine((u) => Object.hasOwn(UNIQUES, u), 'no such unique').nullish(), location: z.string().optional(), gear_place: z.string().nullish(),
  // Whatever it is made of may be unknown today: the thing itself is whole without it. What nobody has made has at most been worn or marked (second world), and nothing else in there.
  made: z.union([z.object({ by: text, of: z.string().max(64), cut: z.string().max(64), finish: z.string().max(64).optional(), worn: amount.optional(), mark: z.string().max(64).optional() }), z.strictObject({ worn: amount.optional(), mark: z.string().max(64).optional() })]).nullish(),
  // Whatever is in there gets added up.
  stats: z.object({ power: amount.optional(), armor: amount.optional(), hp: amount.optional(), crit: amount.optional(), haste: amount.optional(), guard: amount.optional(), spirit: amount.optional() }).catchall(amount),
}).refine((i) => ITEM_BASES[i.base]?.slot === i.slot, 'it is not made for that place')
  .refine((i) => i.location !== 'gear' || placesOf(i.slot).some((p) => p === i.gear_place), 'nobody can wear it there');
const earnings = z.object({ siegeId: z.string(), node, outcome: z.enum(['victory', 'defeat', 'stalemate']), bracket: z.union([z.literal(1), z.literal(2), z.literal(3)]) });
/** Only what every kind has. What it does is optional, and has to be numbers or words. */
const effect = z.object({ label: z.string() }).catchall(z.union([z.number(), z.string(), z.boolean()]));

const problem = (schema: z.ZodType, value: unknown): string | null => {
  const r = schema.safeParse(value), issue = r.error?.issues[0];
  return r.success ? null : `${issue?.path.join('.') || 'value'}: ${issue?.message ?? 'not valid'}`.slice(0, 300);
};
/** Null: fine. Otherwise what is wrong with it. */
export const questProblem = (def: unknown): string | null => problem(questDef, def);
export const itemProblem = (row: unknown): string | null => problem(item, row);
export const earningsProblem = (payload: unknown): string | null => problem(earnings, payload);
export const effectProblem = (payload: unknown): string | null => problem(effect, payload);

// Compile-time proof that what passes here is what the game expects.
const _quest: (d: z.infer<typeof questDef>) => QuestDef = (d) => d as QuestDef;
const _item: (i: z.infer<typeof item>) => Omit<ItemInstance, 'uid' | 'made'> = ({ made: _, ...i }) => i;
const _earned: (e: z.infer<typeof earnings>) => SiegeEarnings = (e) => e;
void [_quest, _item, _earned];

/** Splits rows into those to play with and those to put away. */
export function sift<R>(rows: readonly R[], check: (row: R) => string | null): { good: R[]; bad: { row: R; problem: string }[] } {
  const good: R[] = [], bad: { row: R; problem: string }[] = [];
  for (const row of rows) { const p = check(row); if (p === null) good.push(row); else bad.push({ row, problem: p }); }
  return { good, bad };
}

/** The tables rows may be taken out of, and the column that names one. */
const KEYS = { front_nodes: 'id', front_convoys: 'id', front_lands: 'id', character_items: 'uid', character_quests: 'quest_id', pending_rewards: 'id', siege_quests: 'id', world_modifiers: 'id', settlements: 'id', settlement_folk: 'character_id', war_holds: 'id', war_marches: 'id' } as const;

/** Moves rows into quarantine, whole. Belongs into the transaction that has read them. */
export async function quarantine(sql: Sql, source: keyof typeof KEYS, bad: readonly { key: string; problem: string }[], characterId: string | null, log: (line: string) => void): Promise<void> {
  if (bad.length === 0) return;
  const key = KEYS[source];
  // Names of tables and columns come from the list above, never from data.
  await sql(
    `with bad as (select * from jsonb_to_recordset($1::jsonb) as b(key text, problem text)),
       gone as (delete from ${source} t using bad where t.${key}::text = bad.key and ($2::uuid is null ${characterId === null ? '' : 'or t.character_id = $2'}) returning to_jsonb(t) as row, bad.problem)
     insert into quarantine (source, character_id, row, problem) select $3, $2, gone.row, gone.problem from gone`, [JSON.stringify(bad), characterId, source]);
  for (const b of bad) log(`quarantined ${source} ${b.key}${characterId === null ? '' : ` of character ${characterId}`}: ${b.problem}`);
}
