import { z } from 'zod';

/** Schemas for protocol/friends.ts. Looser than for new names: one that cannot exist belongs to nobody. */
const who = z.string().regex(/^[0-9a-f]{16}$/), name = z.string().trim().min(1).max(32);

const command = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('ask'), name }),
  z.strictObject({ k: z.enum(['accept', 'refuse', 'withdraw', 'remove', 'unblock']), who }),
  z.strictObject({ k: z.literal('block'), who: who.optional(), name: name.optional() }),
  z.strictObject({ k: z.literal('listed'), on: z.boolean() }),
  z.strictObject({ k: z.literal('look'), at: z.enum(['friends', 'world']).nullable() }),
]);

export const friendMsgSchemas = [
  z.strictObject({ t: z.literal('friend'), cmd: command }),
  // Room for the name in front of what one may say.
  z.strictObject({ t: z.literal('whisper'), to: name.nullable(), text: z.string().trim().min(1).max(220) }),
] as const;
