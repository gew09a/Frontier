import { clientMsgSchema } from '../src/validation.ts';
export * from '../src/index.ts';
export const clientMsgSafe = (m: unknown): boolean => clientMsgSchema.safeParse(m).success;
