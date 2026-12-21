import type { CreateModule } from '../contracts.ts';
import { createTempHud } from './tempHud.ts';

/**
 * Presentation plug-ins, mounted in this order once the player is in the world. M2 adds the HUD,
 * VFX and audio here (and removes the temporary HUD); nothing else in the game core changes.
 */
export const MODULES: readonly CreateModule[] = [createTempHud];
