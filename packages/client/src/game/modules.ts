import { AT_HOME } from '@frontier/shared';
import type { CreateModule } from '../contracts.ts';
import { createAudio } from '../audio/index.ts';
import { createVfx } from '../render/vfx/index.ts';
import { createCraftNodes } from '../render/crafts/index.ts';
import { createHud } from '../ui/index.ts';
import { createRefugeLater } from './refuge.ts';

/**
 * Presentation plug-ins, mounted in this order once the player is in the world. VFX and
 * audio join the HUD here; nothing else in the game core changes.
 */
export const MODULES: readonly CreateModule[] = [createHud, createVfx, createAudio, createCraftNodes, ...(AT_HOME ? [] : [createRefugeLater])];
