import { z } from 'zod';

const id = z.string().min(1).max(64).regex(/^[a-z0-9_:.-]+$/i).optional();
export const frontDevSchemas = [
  z.strictObject({ k: z.literal('node'), do: z.enum(['list', 'goto', 'phase', 'camps', 'captain', 'wake', 'pitch']), id, to: z.enum(['enemy', 'contested', 'staging', 'front', 'pacified']).optional(), n: z.number().int().min(0).max(3).optional() }),
  z.strictObject({ k: z.literal('war'), do: z.enum(['alert', 'fast', 'reset', 'raid', 'attack', 'goods']), id, n: z.number().min(0).max(1000).optional() }),
] as const;
