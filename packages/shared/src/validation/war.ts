import { z } from 'zod';

export const warDevSchemas = [
  z.strictObject({ k: z.literal('hold'), do: z.enum(['list', 'goto', 'free', 'lose', 'march', 'captain', 'strength']), id: z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i).optional(), n: z.number().int().min(0).max(100).optional() }),
] as const;
