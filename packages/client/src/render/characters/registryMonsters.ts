import type { CharacterDefinition } from './body.ts';
import { ogre, ogreShaman } from './bodies/giants/ogre.ts';
import { ram } from './bodies/wilds/ram.ts';
import { snowWolf } from './bodies/wilds/snow-wolf.ts';
import { elderStag, stag } from './bodies/wilds/stag.ts';

/** The bestiary of the Aldermark from level 8 up, except the dead, the dragons and the birds. Sizes, clips and tints: docs/monsters.md. */
export const MONSTERS: Readonly<Record<string, CharacterDefinition>> = {
  // Giants
  ogre, ogre_shaman: ogreShaman,
  // Beasts
  stag, elder_stag: elderStag, ram, snow_wolf: snowWolf,
};
