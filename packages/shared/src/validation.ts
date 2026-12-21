import { z } from 'zod';
import type { ClientMsg } from './protocol.ts';

/**
 * Shape-level validation of every client message. The server's net/validate.ts is the only
 * caller; rule-level checks (range, cooldown, ownership) belong to the systems that own them.
 */
const id = z.number().int().nonnegative().max(2 ** 31);
const finite = z.number().refine(Number.isFinite);
const unit = z.number().min(-1.001).max(1.001);
const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);
const slot = z.enum(['weapon', 'armor', 'trinket']);
const world = z.number().min(-5000).max(5000);

const command = z.tuple([id, unit, unit, finite.refine((v) => Math.abs(v) < 1000), z.number().int().min(0).max(7)]);

const dev = z.discriminatedUnion('k', [
  z.strictObject({ k: z.literal('scene'), id: z.enum(['combat_sandbox', 'player_town', 'frontier_skirmish', 'active_siege', 'ai_stronghold']) }),
  z.strictObject({ k: z.literal('teleport'), x: world, z: world }),
  z.strictObject({ k: z.literal('level'), level: z.number().int().min(1).max(20) }),
  z.strictObject({ k: z.literal('heal') }),
  z.strictObject({ k: z.literal('resetZone') }),
  z.strictObject({ k: z.literal('god'), on: z.boolean() }),
  z.strictObject({ k: z.literal('giveItem'), base: key, ilvl: z.number().int().min(1).max(30) }),
  z.strictObject({ k: z.literal('kill'), id }),
]);

export const clientMsgSchema = z.discriminatedUnion('t', [
  z.strictObject({ t: z.literal('join'), token: z.string().max(200).optional(), characterId: z.string().max(64).optional(), name: z.string().trim().min(2).max(16).regex(/^[\p{L}][\p{L}' -]*$/u).optional(), classId: z.enum(['warrior', 'mage', 'ranger']).optional() }),
  z.strictObject({ t: z.literal('input'), c: z.array(command).min(1).max(30) }),
  z.strictObject({ t: z.literal('target'), id: id.nullable() }),
  z.strictObject({ t: z.literal('cast'), req: id, abil: key, target: id.nullable(), seq: id }),
  z.strictObject({ t: z.literal('stopCast') }),
  z.strictObject({ t: z.literal('auto'), on: z.boolean() }),
  z.strictObject({ t: z.literal('interact'), id }),
  z.strictObject({ t: z.literal('loot'), id }),
  z.strictObject({ t: z.literal('equip'), uid: key }),
  z.strictObject({ t: z.literal('unequip'), slot }),
  z.strictObject({ t: z.literal('destroyItem'), uid: key }),
  z.strictObject({ t: z.literal('quest'), action: z.enum(['accept', 'abandon', 'turnin']), questId: key }),
  z.strictObject({ t: z.literal('respawn') }),
  z.strictObject({ t: z.literal('chat'), text: z.string().trim().min(1).max(200) }),
  z.strictObject({ t: z.literal('ping'), c: finite }),
  z.strictObject({ t: z.literal('dev'), cmd: dev }),
]);

// Compile-time proof that the schema and the protocol type agree.
type Parsed = z.infer<typeof clientMsgSchema>;
const _forward: (m: Parsed) => ClientMsg = (m) => m;
void _forward;
