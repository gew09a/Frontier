import { z } from 'zod';
import { BOT_SKILLS, POWER, RANK, SIDE_MOST, type BotSkill } from '../proving/kits.ts';
import { MODE_IDS, type ModeId } from '../proving/modes.ts';
import { treeIdSchema } from './talents.ts';

/** The form of what clients ask of the Proving Ground. Whether a tree belongs to its class is for properKit to say (../proving/kits.ts). */
const t = z.literal('proving');
const side = z.union([z.literal(0), z.literal(1)]);
const kit = z.strictObject({ classId: z.enum(['warrior', 'mage', 'ranger']), tree: treeIdSchema, power: z.number().int().min(POWER.least).max(POWER.most), rank: z.number().int().min(RANK.least).max(RANK.most) });
const ofSide = z.array(kit).min(1).max(SIDE_MOST);

export const provingMsgSchema = z.discriminatedUnion('do', [
  z.strictObject({ t, do: z.literal('kit'), kit }),
  z.strictObject({ t, do: z.literal('side'), side: side.nullable() }),
  z.strictObject({ t, do: z.literal('mode'), mode: z.enum(MODE_IDS as [ModeId, ...ModeId[]]) }),
  z.strictObject({ t, do: z.literal('bots'), fill: z.boolean(), skill: z.enum(BOT_SKILLS as [BotSkill, ...BotSkill[]]), lineUp: z.tuple([ofSide, ofSide]) }),
  z.strictObject({ t, do: z.literal('start') }),
  z.strictObject({ t, do: z.literal('stop') }),
]);
