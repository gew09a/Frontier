import type { FrontPart } from '../settle.ts';
import { runArms } from './arms.ts';

/** Gear on the second world's battlefields: one line in parts.ts. */
export const gearOfTheShore: FrontPart = { id: 'gear', run: runArms };
