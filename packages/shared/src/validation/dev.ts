import { z } from 'zod';
import { UNDER_M } from '../caves/under.ts';
import { MUTE_MAX_MIN } from '../protocol/dev.ts';
import { ZONES, type ZoneId } from '../zones.ts';

const id = z.number().int().nonnegative().max(2 ** 31);

export const ownerDevSchemas = [
  z.strictObject({ k: z.literal('self'), what: z.enum(['oneBlow', 'unnoticed', 'unseen']), on: z.boolean() }),
  z.strictObject({ k: z.literal('people'), on: z.boolean() }),
  z.strictObject({ k: z.literal('person'), do: z.enum(['goto', 'bring', 'watch', 'heal', 'free', 'kick']), id }),
  z.strictObject({ k: z.literal('mute'), id, minutes: z.number().int().min(0).max(MUTE_MAX_MIN) }),
  z.strictObject({ k: z.literal('unwatch') }),
  z.strictObject({ k: z.literal('toPoint'), zone: z.enum(Object.keys(ZONES) as [ZoneId, ...ZoneId[]]), x: z.number().min(-5120).max(2 * UNDER_M + 5120), z: z.number().min(-5120).max(5120) }),
] as const;
