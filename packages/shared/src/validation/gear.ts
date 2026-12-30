import { z } from 'zod';
import { ARMOR_CLASSES, GEAR_SLOTS, RARITIES, type GearSlot, type Rarity, type ArmorClass } from '../items/types.ts';
import { INVENTORY_SIZE } from '../items/shelf.ts';

/** Shapes of the messages in protocol/gear.ts. */
const key = z.string().min(1).max(64).regex(/^[a-z0-9_:-]+$/i);
const place = z.enum(GEAR_SLOTS as [GearSlot, ...GearSlot[]]), rarity = z.enum(RARITIES as [Rarity, ...Rarity[]]);
const square = z.number().int().min(0).max(INVENTORY_SIZE);

export const gearMsgs = [
  z.strictObject({ t: z.literal('equip'), uid: key, place: place.optional() }),
  z.strictObject({ t: z.literal('unequip'), slot: place, at: square.optional() }),
  z.strictObject({ t: z.literal('swapWorn'), a: place, b: place }),
  z.strictObject({ t: z.literal('destroyItem'), uid: key }),
  z.strictObject({ t: z.literal('moveItem'), uid: key, to: square }),
  z.strictObject({ t: z.literal('sortBag') }),
] as const;

export const gearDev = [
  z.strictObject({ k: z.literal('front'), do: z.enum(['learn', 'firsts', 'kit', 'arms', 'wear', 'mastery', 'chorus', 'old', 'marks', 'hour', 'great', 'camp', 'cave', 'job']), n: z.number().int().min(0).max(100).optional() }),
  z.strictObject({ k: z.literal('giveItem'), base: key, ilvl: z.number().int().min(1).max(60), rarity: rarity.optional() }),
  z.strictObject({ k: z.literal('giveSet'), ilvl: z.number().int().min(1).max(60), rarity, role: z.enum(['damage', 'tank', 'heal']).optional(), armor: z.enum(ARMOR_CLASSES as [ArmorClass, ...ArmorClass[]]).optional(), set: key.optional() }),
] as const;
