import { z } from 'zod';
import { DUNGEON_IDS, type DungeonId } from '../dungeons/index.ts';
import { ZONES, type ZoneId } from '../zones.ts';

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
  z.strictObject({ k: z.literal('seek'), tale: z.string().min(1).max(96).regex(/^[a-z0-9_:.-]+$/i).nullable() }),
  z.strictObject({ k: z.literal('join'), id }),
  z.strictObject({ k: z.literal('reset') }),
]);

/** Whether it lies in that land is for the server to say (world/party/marks.ts); no land reaches further than this. */
const metre = z.number().min(-5120).max(5120);
const place = { zone: z.enum(Object.keys(ZONES) as [ZoneId, ...ZoneId[]]), x: metre, z: metre };
const mark = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('ping'), ...place }),
  z.strictObject({ k: z.literal('way'), ...place }),
  z.strictObject({ k: z.literal('unway') }),
]);

export const partyMsgSchemas = [z.strictObject({ t: z.literal('party'), cmd: command }), z.strictObject({ t: z.literal('partyMark'), cmd: mark })] as const;

export const partyDevSchemas = [
  z.strictObject({ k: z.literal('dungeon'), id: dungeon }),
  z.strictObject({ k: z.literal('dungeonAt'), room: z.string().min(1).max(48).regex(/^[a-z0-9_-]+$/i), clear: z.boolean().optional() }),
] as const;
