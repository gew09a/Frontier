import type { LandDef } from '../types.ts';
import { LARDER } from './larder.ts';
import { SHORE } from './shore.ts';

/** Every land there is, in the order in which one comes to them: the first one has the portal. A new one is a file beside this one and a word here (docs/FRONTLINE.md, "How to add a land"). */
export const LANDS: readonly LandDef[] = [SHORE, LARDER];
