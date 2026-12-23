import { z } from 'zod';

/** Shapes of the messages in protocol/finds.ts. */
export const findMsgs = [z.strictObject({ t: z.literal('find'), npc: z.number().int().nonnegative().max(2 ** 31), pick: z.number().int().min(0).max(9) })] as const;
export const findDev = [z.strictObject({ k: z.literal('find'), id: z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i) }), z.strictObject({ k: z.literal('finds'), do: z.enum(['reveal', 'forget']) })] as const;
