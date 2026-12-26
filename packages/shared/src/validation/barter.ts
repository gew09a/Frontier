import { z } from 'zod';
import { BARTER_PLACES } from '../barter.ts';
import { MAX_COINS } from '../data/goods.ts';

/** Schemas for protocol/barter.ts. Whether somebody has what he offers is for the rules (shared/src/barter.ts). */
const key = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i), count = z.number().int().min(0).max(2 ** 31);
const offered = z.union([z.strictObject({ uid: key }), z.strictObject({ good: key, n: z.number().int().min(1).max(9999) })]);

const command = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('ask'), name: z.string().trim().min(1).max(32).optional(), id: count.optional() }),
  z.strictObject({ k: z.enum(['yes', 'no', 'end']) }),
  z.strictObject({ k: z.literal('offer'), n: count, things: z.array(offered).max(BARTER_PLACES), coins: z.number().int().min(0).max(MAX_COINS) }),
  z.strictObject({ k: z.literal('lock'), on: z.boolean() }),
  z.strictObject({ k: z.literal('accept'), rev: count }),
]);

export const barterMsgSchemas = [z.strictObject({ t: z.literal('barter'), cmd: command })] as const;
