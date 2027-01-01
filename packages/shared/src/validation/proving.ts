import { z } from 'zod';
import { BOSS_IDS } from '../proving/bosses.ts';
import type { BossId } from '../proving/bossFoes.ts';
import { FOES_MOST, GROUP_IDS, isKind, type GroupId } from '../proving/foes.ts';
import { BOT_SKILLS, POWER, RANK, SIDE_MOST, type BotSkill } from '../proving/kits.ts';
import { MODE_IDS, type ModeId } from '../proving/modes.ts';
import { treeIdSchema } from './talents.ts';

/** The form of what clients ask of the Proving Ground. Whether a tree belongs to its class is for properKit to say (../proving/kits.ts). */
const t = z.literal('proving');
const side = z.union([z.literal(0), z.literal(1)]);
const power = z.number().int().min(POWER.least).max(POWER.most);
const kit = z.strictObject({ classId: z.enum(['warrior', 'mage', 'ranger']), tree: treeIdSchema, power, rank: z.number().int().min(RANK.least).max(RANK.most) });
const ofSide = z.array(kit).min(1).max(SIDE_MOST);
const foes = z.strictObject({ boss: z.enum(BOSS_IDS as [BossId, ...BossId[]]), group: z.enum(GROUP_IDS as [GroupId, ...GroupId[]]), kind: z.string().max(64).refine(isKind), count: z.number().int().min(1).max(FOES_MOST), power });

const mode = z.enum(MODE_IDS as [ModeId, ...ModeId[]]), bots = { fill: z.boolean(), skill: z.enum(BOT_SKILLS as [BotSkill, ...BotSkill[]]), lineUp: z.tuple([ofSide, ofSide]) };
/** Whether it is a name is for properRoomName to say (../proving/rooms.ts), so that whoever has typed it hears why not. */
export const roomSchema = z.string().max(64);

export const provingMsgSchema = z.discriminatedUnion('do', [
  z.strictObject({ t, do: z.literal('kit'), kit }),
  z.strictObject({ t, do: z.literal('side'), side: side.nullable() }),
  z.strictObject({ t, do: z.literal('mode'), mode }),
  z.strictObject({ t, do: z.literal('bots'), ...bots }),
  z.strictObject({ t, do: z.literal('foes'), foes }),
  z.strictObject({ t, do: z.literal('start') }),
  z.strictObject({ t, do: z.literal('stop') }),
  z.strictObject({ t, do: z.literal('room'), room: roomSchema }),
  z.strictObject({ t, do: z.literal('anew'), mode, ...bots, foes, go: z.boolean() }),
]);
