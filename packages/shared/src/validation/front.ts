import { z } from 'zod';

const id = z.string().min(1).max(64).regex(/^[a-z0-9_:.-]+$/i).optional();
const npc = z.number().int().nonnegative().max(2 ** 31), key = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i);
export const frontMsgs = [z.discriminatedUnion('do', [
  z.strictObject({ t: z.literal('front'), do: z.literal('horn') }),
  z.strictObject({ t: z.literal('front'), do: z.literal('crouch'), on: z.boolean() }),
  z.strictObject({ t: z.literal('front'), do: z.literal('give'), npc, id: key, n: z.number().int().min(1).max(999) }),
  z.strictObject({ t: z.literal('front'), do: z.literal('spare'), npc, uid: key }),
])] as const;
export const frontDevSchemas = [
  z.strictObject({ k: z.literal('node'), do: z.enum(['list', 'goto', 'phase', 'camps', 'captain', 'wake', 'pitch', 'street', 'siege', 'quarter']), id, to: z.enum(['enemy', 'contested', 'staging', 'front', 'pacified']).optional(), n: z.number().int().min(0).max(9).optional() }),
  z.strictObject({ k: z.literal('picket'), do: z.enum(['goto', 'them', 'ours', 'none', 'attack']), id }),
  z.strictObject({ k: z.literal('post'), do: z.enum(['list', 'goto', 'them', 'ours', 'none', 'attack', 'grow', 'wagon', 'camp', 'patrol', 'ring', 'push']), n: z.number().int().min(0).max(99).optional() }),
  z.strictObject({ k: z.literal('war'), do: z.enum(['alert', 'fast', 'reset', 'raid', 'wreck', 'attack', 'goods', 'before', 'away']), id, n: z.number().min(0).max(1000).optional() }),
  z.strictObject({ k: z.literal('master'), do: z.enum(['list', 'propose', 'yes', 'no']), n: z.number().int().min(1).max(99).optional() }),
  z.strictObject({ k: z.literal('trouble'), do: z.enum(['list', 'open', 'goto', 'grow', 'end', 'soon', 'breach']), id, n: z.number().int().min(0).max(9999).optional() }),
  z.strictObject({ k: z.literal('line'), do: z.enum(['list', 'goto', 'open', 'burn', 'shut', 'ours', 'meet']), n: z.number().int().min(0).max(99).optional() }),
  z.strictObject({ k: z.literal('deep'), do: z.enum(['on', 'off', 'list', 'goto', 'run', 'alarm', 'hide', 'trip', 'die']), n: z.number().int().min(0).max(99).optional() }),
  z.strictObject({ k: z.literal('hall'), do: z.enum(['list', 'goto', 'in', 'clear', 'warm', 'break', 'mend']), id, n: z.number().int().min(1).max(99).optional() }),
] as const;
