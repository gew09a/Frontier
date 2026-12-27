import { clientMsgSchema } from '../src/validation.ts';
export * from '../src/index.ts';
export { isArm } from '../src/items/profiles.ts';
export { madeFor } from '../src/items/bases.ts';
export const clientMsgSafe = (m: unknown): boolean => clientMsgSchema.safeParse(m).success;
