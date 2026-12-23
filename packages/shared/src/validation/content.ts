import { z } from 'zod';

const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);
/** Shapes of the messages in protocol/content.ts. */
export const contentMsgs = [z.strictObject({ t: z.literal('tool'), tale: key, target: z.number().int().nonnegative().max(2 ** 31) })] as const;
