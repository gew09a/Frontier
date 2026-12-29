import { z } from 'zod';
import type { NodeId } from '../types.ts';
import { MASTER } from './limits.ts';
import type { Order, OrderRecord } from './types.ts';

/** What may come in as an order, from the desk or out of the database. Whether it can be done is another question (rules.ts). Not part of the game's page: only servers read it. */
const node = z.string().max(40).regex(/^[a-z][a-z0-9_]*\.\d{1,2}$/).transform((s) => s as NodeId), men = z.number().int().min(1).max(60), hours = z.number().min(0.5).max(48), line = z.string().max(400);
export const orderSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('aim'), from: node, at: node, hours }),
  z.strictObject({ type: z.literal('lieutenant'), who: z.string().max(20).regex(/^[a-z]+$/), from: node, to: node, men }),
  z.strictObject({ type: z.literal('raid'), node, hours }),
  z.strictObject({ type: z.literal('rift'), place: z.string().max(64).regex(/^[a-z0-9_.]+$/) }),
  z.strictObject({ type: z.literal('siege'), from: node, to: node, men }),
  z.strictObject({ type: z.literal('night'), from: node, to: node, men, inHours: hours }),
  z.strictObject({ type: z.literal('rumour'), node, text: z.string().trim().min(1).max(MASTER.words), bounty: z.strictObject({ for: z.enum(['hold', 'escort', 'camp', 'trouble']), pieces: z.number().int().min(1).max(200), hours }).nullable() }),
]) satisfies z.ZodType<Order>;
const num = z.number().finite().nullable();
export const orderRecordSchema = z.object({
  id: z.uuid(), at: z.number().finite(), by: z.enum(['rules', 'hand']), why: line, order: orderSchema, status: z.enum(['waiting', 'approved', 'rejected', 'running', 'done', 'failed', 'stale']),
  note: line.nullable(), decidedAt: num, dueAt: num, until: num, convoy: num, trouble: num, outcome: line.nullable(), paid: z.array(z.string().max(64)).max(20_000).optional(),
}) satisfies z.ZodType<OrderRecord>;
/** What the desk asks for. `id` and `propose` are the only two ways in. */
export const councilAskSchema = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('look') }),
  z.strictObject({ do: z.literal('propose'), order: orderSchema.nullable(), why: line.optional() }),
  z.strictObject({ do: z.literal('edit'), id: z.uuid(), order: orderSchema }),
  z.strictObject({ do: z.literal('yes'), id: z.uuid(), /** What the person saw when he said it. */ order: orderSchema, note: line.optional() }),
  z.strictObject({ do: z.literal('no'), id: z.uuid(), note: line.optional() }),
]);
export type CouncilAsk = z.infer<typeof councilAskSchema>;
