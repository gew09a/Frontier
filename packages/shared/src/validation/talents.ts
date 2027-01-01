import { z } from 'zod';
import { BAR_SLOTS } from '../talents/bar.ts';
import type { TreeId } from '../talents/types.ts';

/** The form of what clients send about talents and the bar. Whether it is allowed is for the server's world/talents.ts to say, with the rules in ../talents. */
const key = z.string().min(1).max(48).regex(/^[a-z0-9_:-]+$/i);
const TREE_IDS = ['bulwark', 'red_harvest', 'stormblood', 'cinderwright', 'starless', 'hearthkeeper', 'deadeye', 'briarfoot', 'packbond'] as const satisfies readonly TreeId[];
export const treeIdSchema = z.enum(TREE_IDS);

export const talentMsgSchemas = [
  z.strictObject({ t: z.literal('talents'), talents: z.record(key, z.number().int().min(1).max(5)).refine((t) => Object.keys(t).length <= 80, 'too many talents') }),
  z.strictObject({ t: z.literal('respec') }),
  z.strictObject({ t: z.literal('bar'), bar: z.array(key.nullable()).length(BAR_SLOTS) }),
] as const;

export const talentDevSchemas = [
  z.strictObject({ k: z.literal('respec') }),
  z.strictObject({ k: z.literal('talentTree'), tree: z.enum(TREE_IDS), points: z.number().int().min(0).max(50).optional() }),
] as const;

/** Auras a cast counts on. */
export const usingSchema = z.array(key).max(4).optional();
