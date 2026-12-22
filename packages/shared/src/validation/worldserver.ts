import { z } from 'zod';

const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);

export const worldClientSchemas = [
  z.strictObject({ t: z.literal('way'), to: key }),
] as const;

export const worldDevSchemas = [
  z.strictObject({ k: z.literal('fly'), on: z.boolean().optional(), seq: z.number().int().nonnegative().max(2 ** 31).optional() }),
  z.strictObject({ k: z.literal('goto'), to: z.string().trim().min(1).max(60) }),
  z.strictObject({ k: z.literal('speed'), factor: z.number().min(0.1).max(10) }),
] as const;
