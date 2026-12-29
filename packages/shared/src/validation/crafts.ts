import { z } from 'zod';
import { TRADE_IDS } from '../crafts/trades.ts';
import type { TradeId } from '../crafts/types.ts';

/** Shapes of the messages in protocol/crafts.ts. */
const id = z.number().int().nonnegative().max(2 ** 31), key = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i), trade = z.enum(TRADE_IDS as [TradeId, ...TradeId[]]);
export const craftMsgs = [
  z.discriminatedUnion('do', [
    z.strictObject({ t: z.literal('craft'), do: z.literal('make'), npc: id, pattern: key, of: key, cut: key, tale: key.optional() }),
    z.strictObject({ t: z.literal('craft'), do: z.literal('take'), npc: id, trade }),
    z.strictObject({ t: z.literal('craft'), do: z.literal('leave'), trade }),
    z.strictObject({ t: z.literal('craft'), do: z.literal('mark'), npc: id, uid: key, mark: key }),
    z.strictObject({ t: z.literal('craft'), do: z.literal('share'), npc: id }),
    z.strictObject({ t: z.literal('craft'), do: z.literal('unmark'), npc: id, uid: key }),
  ]),
  z.strictObject({ t: z.literal('skin'), id }),
] as const;
export const craftDev = [z.strictObject({ k: z.literal('craft'), hand: z.number().int().min(1).max(50).optional(), stores: z.number().int().min(0).max(999).optional() })] as const;
