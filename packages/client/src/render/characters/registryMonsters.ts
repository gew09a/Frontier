import type { CharacterDefinition } from './body.ts';
import { waterElemental } from './bodies/elementals/water.ts';
import { ogre, ogreShaman } from './bodies/giants/ogre.ts';
import { osier, spriteSwarm } from './bodies/giants/osier.ts';
import { treant } from './bodies/giants/treant.ts';
import { fenHag } from './bodies/peoples/hag.ts';
import { pirateCaptain, pirateCutlass, pirateGunner } from './bodies/peoples/pirates.ts';
import { hedgeReeve, hedgeSlinger, hedgeStrawman } from './bodies/peoples/strawmen.ts';
import { crabGiant } from './bodies/wilds/crab.ts';
import { ooze } from './bodies/wilds/ooze.ts';
import { ram } from './bodies/wilds/ram.ts';
import { snowWolf } from './bodies/wilds/snow-wolf.ts';
import { elderStag, stag } from './bodies/wilds/stag.ts';
import { frogGiant } from './bodies/wilds/toad.ts';

/** The bestiary of the Aldermark from level 8 up, except the dead, the dragons and the birds. Sizes, clips and tints: docs/monsters.md. */
export const MONSTERS: Readonly<Record<string, CharacterDefinition>> = {
  // Elements
  water_elemental: waterElemental,
  // Giants
  ogre, ogre_shaman: ogreShaman, treant,
  // Of the wood
  osier, sprite_swarm: spriteSwarm,
  // Peoples
  hedge_strawman: hedgeStrawman, hedge_slinger: hedgeSlinger, hedge_reeve: hedgeReeve, fen_hag: fenHag,
  pirate_cutlass: pirateCutlass, pirate_gunner: pirateGunner, pirate_captain: pirateCaptain,
  // Beasts
  stag, elder_stag: elderStag, ram, snow_wolf: snowWolf,
  crab_giant: crabGiant, frog_giant: frogGiant, ooze,
};
