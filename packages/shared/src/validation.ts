import { LAND_HALF } from './frontline/near/switch.ts';
import { TIER_SHEET, UNDER_M } from './caves/under.ts';
import { z } from 'zod';
import { MAX_LEVEL } from './constants.ts';
import { NODE_IDS, type NodeId } from './data/nodes.ts';
import { dmDirectiveSchema } from './dm.ts';
import { isReservedName } from './names.ts';
import { FRAME_PARTS, type FramePart, type FrameReport } from './frames.ts';
import type { ClientMsg } from './protocol.ts';
import { barterMsgSchemas } from './validation/barter.ts';
import { friendMsgSchemas } from './validation/friends.ts';
import { partyDevSchemas, partyMsgSchemas } from './validation/party.ts';
import { civicClientSchemas, civicDevSchemas } from './validation/cities.ts';
import { warDevSchemas } from './validation/war.ts';
import { frontDevSchemas, frontMsgs } from './validation/front.ts';
import { ownerDevSchemas } from './validation/dev.ts';
import { contentMsgs } from './validation/content.ts';
import { craftDev, craftMsgs } from './validation/crafts.ts';
import { findDev, findMsgs } from './validation/finds.ts';
import { worldClientSchemas, worldDevSchemas } from './validation/worldserver.ts';
import { gearDev, gearMsgs } from './validation/gear.ts';
import { provingMsgSchema, roomSchema } from './validation/proving.ts';
import { talentDevSchemas, talentMsgSchemas, usingSchema } from './validation/talents.ts';

/**
 * Shape-level validation of every client message. The server's net/validate.ts is the only
 * caller; rule-level checks (range, cooldown, ownership) belong to the systems that own them.
 */
const id = z.number().int().nonnegative().max(2 ** 31);
const finite = z.number().refine(Number.isFinite);
const unit = z.number().min(-1.001).max(1.001);
const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);
/** The largest zone reaches so far from its middle: 5120 m. */
const world = z.number().min(-LAND_HALF).max(LAND_HALF), below = z.number().min(UNDER_M - LAND_HALF).max(2 * UNDER_M + LAND_HALF), /** The tiers of a dungeon (dungeons/ground.ts). */ above = z.number().min(TIER_SHEET * UNDER_M - LAND_HALF).max((TIER_SHEET + 24) * UNDER_M + LAND_HALF);
const NAME_RULE = 'Names are 2 to 16 letters. Spaces, hyphens and apostrophes are fine after the first letter.';
const characterName = z.string().trim().min(2, NAME_RULE).max(16, NAME_RULE).regex(/^[\p{L}][\p{L}' -]*$/u, NAME_RULE)
  .refine((name) => !isReservedName(name), 'That name belongs to the world, or to whoever runs it. Please pick another.');
const node = z.enum(NODE_IDS as [NodeId, ...NodeId[]]);
const classId = z.enum(['warrior', 'mage', 'ranger']);

const command = z.tuple([id, unit, unit, finite.refine((v) => Math.abs(v) < 1000), z.number().int().min(0).max(7), unit.optional()]);

const dev = z.discriminatedUnion('k', [
  ...partyDevSchemas,
  ...worldDevSchemas,
  ...civicDevSchemas,
  ...warDevSchemas,
  ...frontDevSchemas,
  z.strictObject({ k: z.literal('scene'), id: z.enum(['briarvale', 'combat_sandbox', 'player_town', 'frontier_skirmish', 'active_siege', 'ai_stronghold']) }),
  z.strictObject({ k: z.literal('teleport'), x: z.union([world, below, above]), z: world }),
  z.strictObject({ k: z.literal('level'), level: z.number().int().min(1).max(MAX_LEVEL) }),
  z.strictObject({ k: z.literal('heal') }),
  z.strictObject({ k: z.literal('resetZone') }),
  z.strictObject({ k: z.literal('god'), on: z.boolean() }),
  ...gearDev,
  z.strictObject({ k: z.literal('giveGood'), id: key, n: z.number().int().min(1).max(99) }),
  z.strictObject({ k: z.literal('coins'), amount: z.number().int().min(-1_000_000).max(1_000_000) }),
  z.strictObject({ k: z.literal('learnAll'), rank: z.number().int().min(0).max(10) }),
  z.strictObject({ k: z.literal('tale'), id: key, state: z.enum(['done', 'ready', 'active']), parts: z.array(z.number().int().min(0).max(99)).max(16).optional() }),
  z.strictObject({ k: z.literal('kill'), id }),
  z.strictObject({
    k: z.literal('setNode'), node, tier: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(), owner: z.enum(['player', 'ai', 'neutral']).optional(),
    stronghold: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).optional(), ruined: z.boolean().optional(), xp: z.number().min(0).max(100_000).optional(),
  }),
  z.strictObject({ k: z.literal('addNodeXp'), node, amount: z.number().min(0).max(100_000) }),
  z.strictObject({ k: z.literal('advanceDays'), days: z.number().min(0).max(365) }),
  z.strictObject({ k: z.literal('quest'), id: key, progress: z.number().int().min(0).max(1000) }),
  z.strictObject({ k: z.literal('siegeDeclare'), node, intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]) }),
  z.strictObject({ k: z.literal('siegeSet'), node, meter: z.number().min(-99.9).max(99.9).optional(), day: z.number().min(0).max(7).optional() }),
  z.strictObject({ k: z.literal('siegeEnd'), node, outcome: z.enum(['victory', 'defeat']) }),
  z.strictObject({ k: z.literal('clock'), scale: z.number().min(0.001).max(10_000) }),
  ...talentDevSchemas,
  ...findDev,
  ...craftDev,
  ...ownerDevSchemas,
]);

export const clientMsgSchema = z.discriminatedUnion('t', [
  ...worldClientSchemas,
  ...civicClientSchemas,
  z.strictObject({ t: z.literal('join'), token: z.string().max(200).optional(), characterId: z.string().max(64).optional(), name: characterName.optional(), classId: classId.optional(), room: roomSchema.optional() }),
  z.strictObject({ t: z.literal('input'), c: z.array(command).min(1).max(30) }),
  z.strictObject({ t: z.literal('target'), id: id.nullable() }),
  z.strictObject({ t: z.literal('cast'), req: id, abil: key, target: id.nullable(), seq: id, using: usingSchema }),
  z.strictObject({ t: z.literal('stopCast') }),
  z.strictObject({ t: z.literal('auto'), on: z.boolean() }),
  z.strictObject({ t: z.literal('interact'), id }),
  z.strictObject({ t: z.literal('loot'), id }),
  ...gearMsgs,
  z.strictObject({ t: z.literal('bank'), action: z.enum(['deposit', 'withdraw']), uid: key }),
  z.strictObject({ t: z.literal('quest'), action: z.enum(['accept', 'abandon', 'turnin']), questId: key, rewardChoice: z.number().int().min(0).max(9).optional() }),
  z.strictObject({ t: z.literal('answer'), npc: id, tale: z.string().max(64), goal: z.number().int().min(0).max(15) }),
  z.strictObject({ t: z.literal('service'), npc: id, what: z.enum(['trade', 'bank', 'train', 'rest', 'travel', 'lead', 'delve', 'craft']) }),
  z.strictObject({ t: z.literal('trade'), action: z.enum(['buy', 'sell', 'buyback', 'repair']), id: key, n: z.number().int().min(1).max(999).optional() }),
  z.strictObject({ t: z.literal('sellJunk') }),
  z.strictObject({ t: z.literal('train'), abil: key }),
  z.strictObject({ t: z.literal('useGood'), id: key }),
  z.strictObject({ t: z.literal('respawn') }),
  ...partyMsgSchemas,
  ...friendMsgSchemas,
  ...barterMsgSchemas,
  z.strictObject({ t: z.literal('chat'), text: z.string().trim().min(1).max(200) }),
  z.strictObject({ t: z.literal('ping'), c: finite }),
  z.strictObject({ t: z.literal('dev'), cmd: dev }),
  ...contentMsgs,
  ...talentMsgSchemas,
  ...findMsgs,
  ...craftMsgs,
  ...frontMsgs,
  provingMsgSchema,
]);

// Compile-time proof that the schema and the protocol type agree.
type Parsed = z.infer<typeof clientMsgSchema>;
const _forward: (m: Parsed) => ClientMsg = (m) => m;
void _forward;

// ── HTTP bodies ─────────────────────────────────────────────────────────────────

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const MAX_CHARACTERS = 6;

/** One spelling per name: compatibility forms and repeated spaces cannot be used to look like someone else. */
const tidy = (s: string): string => s.normalize('NFKC').replace(/\s+/g, ' ').trim();
/**
 * What makes two names the same. Computed here and stored next to the name, because lower() in
 * PostgreSQL depends on the locale the database happened to be created with.
 */
export const nameKey = (name: string): string => tidy(name).toLowerCase();

/** The messages reach the player as they are. */
const newUsername = z.string().trim().min(3, 'Usernames have at least 3 characters.').max(32, 'Usernames have at most 32 characters.')
  .regex(/^[a-z0-9][a-z0-9._-]*$/i, 'Usernames use letters A to Z, digits, dots, hyphens and underscores, and start with a letter or digit.');
const newPassword = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

export const registerSchema = z.strictObject({ username: newUsername, password: newPassword });
/** Loose on purpose: a username that cannot exist is a wrong login, not a malformed request. */
export const loginSchema = z.strictObject({ username: z.string().trim().min(1, 'Enter your username.').max(64), password: z.string().min(1, 'Enter your password.').max(PASSWORD_MAX) });
export const createCharacterSchema = z.strictObject({
  name: z.string().max(64, NAME_RULE).transform(tidy).pipe(characterName),
  classId,
});
export const deleteCharacterSchema = z.strictObject({ confirmName: z.string().max(64) });
export const characterIdSchema = z.uuid();
const ms = z.number().min(0).max(120_000), count = z.number().int().min(0).max(1e9), words = z.string().max(160);
const parts = z.strictObject(Object.fromEntries(FRAME_PARTS.map((p) => [p, ms])) as Record<FramePart, typeof ms>);
export const frameReportSchema: z.ZodType<FrameReport> = z.strictObject({
  card: words, browser: words, width: count, height: count, dpr: z.number().min(0).max(16), ratio: z.number().min(0).max(16),
  quality: words, blades: z.number().min(0).max(1), shadows: z.boolean(), finish: z.boolean(), detail: z.number().int().min(0).max(3), wantsShadows: z.boolean(), style: z.string().max(20).default('classic'), seconds: ms, frames: count,
  median: ms, worst: ms, longest: ms, hitchIn: z.enum([...FRAME_PARTS, 'outside']), hitchPart: ms,
  own: parts, peak: parts, gpu: z.strictObject({ median: ms, longest: ms }).nullable(),
  triangles: count, calls: count, living: count, players: count, seen: count, zone: words, place: words, x: finite, z: finite,
});
export { adminFeedbackStateSchema, feedbackIdSchema, feedbackSchema } from './validation/feedback.ts';
export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

// ── Admin API ───────────────────────────────────────────────────────────────────

const atLeastOne = (v: object): boolean => Object.values(v).some((x) => x !== undefined);
export const siegeIdSchema = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i);
export const adminSiegeSchema = z.strictObject({ node, intensity: z.union([z.literal(1), z.literal(2), z.literal(3)]) });
export const adminSiegeSetSchema = z.strictObject({ meter: z.number().min(-100).max(100).optional(), day: z.number().min(0).max(7).optional() })
  .refine(atLeastOne, 'Give a meter, a day, or both.');
export const adminSiegeEndSchema = z.strictObject({ outcome: z.enum(['victory', 'defeat']) });
export const adminClockSchema = z.strictObject({
  /** Game days per real hour. Null: back to what the server is configured with. */
  scale: z.number().positive().max(10_000).nullable().optional(),
  advanceDays: z.number().positive().max(30).optional(),
}).refine(atLeastOne, 'Give a scale, days to advance, or both.');

// ── Dungeon master ──────────────────────────────────────────────────────────────

export const directiveIdSchema = z.uuid();
const revision = z.number().int().min(1);
const remark = z.string().trim().max(500);
export const adminDmRunSchema = z.strictObject({ provider: z.enum(['mock', 'openai']).optional() });
export const adminDirectiveEditSchema = z.strictObject({ revision, directive: dmDirectiveSchema });
export const adminDirectivePreviewSchema = z.strictObject({ directive: dmDirectiveSchema });
export const adminDirectiveApproveSchema = z.strictObject({ revision, note: remark.optional() });
export const adminDirectiveRejectSchema = z.strictObject({ revision, reason: remark });
/** `before`: the time of the last entry the reader already has. */
export const adminPageSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), before: z.iso.datetime().optional() });
export const adminDirectivesPageSchema = adminPageSchema.extend({ status: z.enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUPERSEDED', 'FAILED']).optional() });
