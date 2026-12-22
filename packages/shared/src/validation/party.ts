import { z } from 'zod';
import { DUNGEON_IDS, type DungeonId } from '../dungeons/index.ts';

/** Schemas for protocol/party.ts. */
const id = z.number().int().nonnegative().max(2 ** 31);
const who = z.string().min(1).max(64).regex(/^[a-z0-9#-]+$/i);
const dungeon = z.enum(DUNGEON_IDS as [DungeonId, ...DungeonId[]]);

const command = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('invite'), name: z.string().trim().min(1).max(32).optional(), id: id.optional() }),
  z.strictObject({ k: z.literal('accept') }),
  z.strictObject({ k: z.literal('decline') }),
  z.strictObject({ k: z.literal('leave') }),
  z.strictObject({ k: z.literal('kick'), who }),
  z.strictObject({ k: z.literal('lead'), who }),
  z.strictObject({ k: z.literal('say'), text: z.string().trim().min(1).max(200) }),
  z.strictObject({ k: z.literal('reset') }),
]);

export const partyMsgSchemas = [z.strictObject({ t: z.literal('party'), cmd: command })] as const;

export const partyDevSchemas = [
  z.strictObject({ k: z.literal('dungeon'), id: dungeon }),
  z.strictObject({ k: z.literal('dungeonAt'), room: z.string().min(1).max(48).regex(/^[a-z0-9_-]+$/i), clear: z.boolean().optional() }),
] as const;
