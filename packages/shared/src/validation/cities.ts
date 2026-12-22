import { z } from 'zod';
import { BUILDING_IDS, type BuildingId } from '../settlements/buildings.ts';
import { TRACK_IDS, type Track } from '../settlements/policies.ts';

const id = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i), kind = z.enum(BUILDING_IDS as [BuildingId, ...BuildingId[]]), track = z.enum(TRACK_IDS as [Track, ...Track[]]);
/** Whether it is a good name is for the rules to say, with a reason; here it only has to be a name. */
const name = z.string().trim().min(1).max(40);

const act = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('look'), id }), z.strictObject({ k: z.literal('shut') }),
  z.strictObject({ k: z.literal('found'), name }),
  z.strictObject({ k: z.literal('claim'), id }), z.strictObject({ k: z.literal('leave'), id }), z.strictObject({ k: z.literal('rename'), id, name }),
  z.strictObject({ k: z.literal('tax'), id, pct: z.number().int().min(0).max(100) }), z.strictObject({ k: z.literal('give'), id, coins: z.number().int().min(1).max(100_000_000) }),
  z.strictObject({ k: z.literal('build'), id, kind, lot: z.string().max(12).regex(/^[a-z0-9]+$/).optional() }), z.strictObject({ k: z.literal('mend'), id, kind }), z.strictObject({ k: z.literal('raze'), id, kind }),
  z.strictObject({ k: z.literal('study'), id, track }), z.strictObject({ k: z.literal('forget'), id, track }),
  z.strictObject({ k: z.literal('helper'), id, name: z.string().trim().min(1).max(32), on: z.boolean() }),
  z.strictObject({ k: z.literal('home'), id: id.nullable() }),
  z.strictObject({ k: z.literal('task'), do: z.enum(['take', 'drop', 'hand']), task: z.string().max(100).regex(/^[a-z0-9_:|-]+$/i) }),
  z.strictObject({ k: z.literal('bless') }), z.strictObject({ k: z.literal('ride'), to: id }),
]);
export const civicClientSchemas = [z.strictObject({ t: z.literal('civic'), act })] as const;

/** One schema: two entries with the same `k` would not make a discriminated union. */
export const civicDevSchemas = [
  z.strictObject({ k: z.literal('town'), do: z.enum(['found', 'claim', 'finish', 'remove', 'raid', 'goto', 'stage', 'activity', 'treasury', 'days', 'standing']), n: z.number().min(-1e9).max(1e9).optional(), id: id.optional() }),
] as const;
