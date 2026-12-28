import type { CharacterDefinition } from '../../body.ts';
import { boneArcher, boneMage } from './bonefolk.ts';
import { drowned, drownedMonk, drownedMonkAtRest } from './drowned.ts';
import { frostDead } from './frost.ts';
import { ghoul } from './ghoul.ts';
import { charnelHulk } from './hulk.ts';
import { paleRegent } from './regent.ts';
import { revenant } from './revenant.ts';
import { bogWraith } from './wraith.ts';

export const UNDEAD: Readonly<Record<string, CharacterDefinition>> = {
  ghoul, drowned, drowned_monk: drownedMonk, drowned_monk_at_rest: drownedMonkAtRest, bone_archer: boneArcher, bone_mage: boneMage, revenant, charnel_hulk: charnelHulk, bog_wraith: bogWraith, pale_regent: paleRegent, frost_dead: frostDead,
};
