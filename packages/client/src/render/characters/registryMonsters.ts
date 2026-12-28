import type { CharacterDefinition } from './body.ts';
import { cinderwick, fireElemental } from './bodies/elementals/fire.ts';
import { frostElemental } from './bodies/elementals/frost.ts';
import { magmaBrute, salamander } from './bodies/elementals/magma.ts';
import { riftWarden } from './bodies/elementals/rift.ts';
import { stoneElemental } from './bodies/elementals/stone.ts';
import { stormElemental } from './bodies/elementals/storm.ts';
import { waterElemental } from './bodies/elementals/water.ts';
import { frostGiant, hillGiant } from './bodies/giants/colossi.ts';
import { stoneGolem } from './bodies/giants/golem.ts';
import { ogre, ogreShaman } from './bodies/giants/ogre.ts';
import { osier, spriteSwarm } from './bodies/giants/osier.ts';
import { treant } from './bodies/giants/treant.ts';
import { clanRaider, clanSeer } from './bodies/peoples/clans.ts';
import { embalmed, embalmedPriest, tombGuardian } from './bodies/peoples/embalmed.ts';
import { nomadArcher, nomadBlade, nomadSeer } from './bodies/peoples/glass.ts';
import { fenHag } from './bodies/peoples/hag.ts';
import { lizardHunter, lizardShaman } from './bodies/peoples/lizards.ts';
import { pirateCaptain, pirateCutlass, pirateGunner } from './bodies/peoples/pirates.ts';
import { rimeCaller, rimeHunter } from './bodies/peoples/rime.ts';
import { hedgeReeve, hedgeSlinger, hedgeStrawman } from './bodies/peoples/strawmen.ts';
import { cultBlade, cultThrall, cultVoice } from './bodies/peoples/unlit.ts';
import { veldtArcher, veldtLancer, veldtSinger } from './bodies/peoples/veldt.ts';
import { critterCrab, critterCrow, critterFinch, critterFox, critterFoxSand, critterFoxSnow, critterGull, critterHare, critterHareSnow, critterIguana, critterLizard, critterNewt } from './bodies/wilds/critters.ts';
import { boatCrab, crabGiant } from './bodies/wilds/crab.ts';
import { hyena, quillmane } from './bodies/wilds/hyena.ts';
import { mammoth } from './bodies/wilds/mammoth.ts';
import { giantApe, mirejaw } from './bodies/wilds/mire.ts';
import { ooze } from './bodies/wilds/ooze.ts';
import { goat } from './bodies/wilds/goat.ts';
import { ram } from './bodies/wilds/ram.ts';
import { beetle, scorpion, scorpionGiant } from './bodies/wilds/scorpions.ts';
import { sandWorm, serpentGiant } from './bodies/wilds/serpents.ts';
import { snowWolf } from './bodies/wilds/snow-wolf.ts';
import { elderStag, stag } from './bodies/wilds/stag.ts';
import { frogGiant } from './bodies/wilds/toad.ts';
import { thePotter } from './bodies/host/potter.ts';
import { hostFirepot, hostGanger, hostLevy, hostPike } from './bodies/host/soldiers.ts';
import { complete } from './clips/monsters/complete.ts';

/** The bestiary of the Aldermark from level 8 up, except the dead, the dragons and the birds. Sizes, clips and tints: docs/monsters.md. */
const BODIES: Readonly<Record<string, CharacterDefinition>> = {
  // Elements
  water_elemental: waterElemental, fire_elemental: fireElemental, cinderwick, magma_brute: magmaBrute, salamander, frost_elemental: frostElemental, storm_elemental: stormElemental, stone_elemental: stoneElemental, rift_warden: riftWarden,
  // Giants
  ogre, ogre_shaman: ogreShaman, hill_giant: hillGiant, frost_giant: frostGiant, stone_golem: stoneGolem, treant,
  // Of the wood
  osier, sprite_swarm: spriteSwarm,
  // Peoples
  hedge_strawman: hedgeStrawman, hedge_slinger: hedgeSlinger, hedge_reeve: hedgeReeve, fen_hag: fenHag,
  pirate_cutlass: pirateCutlass, pirate_gunner: pirateGunner, pirate_captain: pirateCaptain,
  cult_thrall: cultThrall, cult_blade: cultBlade, cult_voice: cultVoice, clan_raider: clanRaider, clan_seer: clanSeer,
  veldt_lancer: veldtLancer, veldt_archer: veldtArcher, veldt_singer: veldtSinger,
  lizard_hunter: lizardHunter, lizard_shaman: lizardShaman, embalmed, embalmed_priest: embalmedPriest, tomb_guardian: tombGuardian,
  nomad_blade: nomadBlade, nomad_archer: nomadArcher, nomad_seer: nomadSeer, rime_hunter: rimeHunter, rime_caller: rimeCaller,
  // The Host
  host_levy: hostLevy, host_pike: hostPike, host_firepot: hostFirepot, host_ganger: hostGanger, the_potter: thePotter,
  // Beasts
  stag, elder_stag: elderStag, goat, ram, snow_wolf: snowWolf,
  crab_giant: crabGiant, boat_crab: boatCrab, frog_giant: frogGiant, ooze, hyena, quillmane, mirejaw, giant_ape: giantApe, serpent_giant: serpentGiant, sand_worm: sandWorm, scorpion, scorpion_giant: scorpionGiant, beetle, mammoth,
  // Harmless
  critter_hare: critterHare, critter_hare_snow: critterHareSnow, critter_fox: critterFox, critter_fox_sand: critterFoxSand, critter_fox_snow: critterFoxSnow, critter_lizard: critterLizard, critter_newt: critterNewt, critter_iguana: critterIguana, critter_crab: critterCrab, critter_gull: critterGull, critter_crow: critterCrow, critter_finch: critterFinch,
};
export const MONSTERS: Readonly<Record<string, CharacterDefinition>> = Object.fromEntries(Object.entries(BODIES).map(([id, d]) => [id, { ...d, anim: complete(d.anim) }]));
