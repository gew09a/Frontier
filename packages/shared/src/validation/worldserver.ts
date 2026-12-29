import { z } from 'zod';

const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);

export const worldClientSchemas = [
  z.strictObject({ t: z.literal('way'), to: key }),
] as const;

export const worldDevSchemas = [
  z.strictObject({ k: z.literal('fly'), on: z.boolean().optional(), seq: z.number().int().nonnegative().max(2 ** 31).optional() }),
  z.strictObject({ k: z.literal('goto'), to: z.string().trim().min(1).max(60) }),
  z.strictObject({ k: z.literal('ready'), level: z.number().int().min(1).max(50), stay: z.boolean().optional(), tree: z.string().min(1).max(30).regex(/^[\p{L}' -]+$/u).optional() }),
  z.strictObject({ k: z.literal('page'), n: z.number().int().min(1).max(40), land: z.string().trim().min(1).max(40).optional() }),
  z.strictObject({ k: z.literal('event'), name: z.string().min(1).max(30).regex(/^[a-z]+$/).optional() }),
  z.strictObject({ k: z.literal('xp'), factor: z.number().min(1).max(100) }),
  z.strictObject({ k: z.literal('army'), n: z.number().int().min(0).max(1000), how: z.enum(['stand', 'come', 'away']).optional() }),
  z.strictObject({ k: z.literal('speed'), factor: z.number().min(0.1).max(10) }),
] as const;
