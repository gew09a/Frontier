import { z } from 'zod';
import { LAND_HALF } from '../frontline/near/switch.ts';
import { UNDER_M } from '../caves/under.ts';
import { ACCOUNT_FILTERS, ACCOUNT_SORTS, MUTE_MAX_MIN } from '../protocol/dev.ts';
import { MAX_LEVEL } from '../constants.ts';
import { ZONES, type ZoneId } from '../zones.ts';

const id = z.number().int().nonnegative().max(2 ** 31), key = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i);

export const ownerDevSchemas = [
  z.strictObject({ k: z.literal('self'), what: z.enum(['oneBlow', 'unnoticed', 'unseen']), on: z.boolean() }),
  z.strictObject({ k: z.literal('people'), on: z.boolean() }),
  z.strictObject({ k: z.literal('person'), do: z.enum(['goto', 'bring', 'watch', 'heal', 'free', 'kick']), id }),
  z.strictObject({ k: z.literal('mute'), id, minutes: z.number().int().min(0).max(MUTE_MAX_MIN) }),
  z.strictObject({ k: z.literal('unwatch') }),
  z.strictObject({ k: z.literal('toPoint'), zone: z.enum(Object.keys(ZONES) as [ZoneId, ...ZoneId[]]), x: z.number().min(-LAND_HALF).max(2 * UNDER_M + LAND_HALF), z: z.number().min(-LAND_HALF).max(LAND_HALF) }),
  z.strictObject({ k: z.literal('untale'), id: key }),
  z.strictObject({ k: z.literal('spawn'), id: key, n: z.number().int().min(1).max(10), level: z.number().int().min(1).max(MAX_LEVEL + 10).optional() }),
  z.strictObject({ k: z.literal('remove'), id: id.optional() }),
  z.strictObject({ k: z.literal('resetDungeon') }),
  z.strictObject({ k: z.literal('sky'), hour: z.number().min(0).max(24).optional(), weather: z.enum(['rain', 'clear', 'own']).optional() }),
  z.strictObject({ k: z.literal('announce'), text: z.string().trim().min(1).max(200) }),
  z.strictObject({ k: z.literal('health') }),
  z.strictObject({ k: z.literal('letters'), days: z.number().int().min(1).max(30) }),
  z.strictObject({ k: z.literal('accounts'), q: z.string().max(40), sort: z.enum(ACCOUNT_SORTS), filter: z.enum(ACCOUNT_FILTERS), page: z.number().int().min(0).max(10_000), again: z.literal(true).optional() }),
] as const;
