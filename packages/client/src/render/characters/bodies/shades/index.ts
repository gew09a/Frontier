import type { CharacterDefinition } from '../../body.ts';
import { hollowChoir } from './choir.ts';
import { umbralCultist } from './cultist.ts';
import { lanternEater } from './eater.ts';
import { eclipseHorror } from './eclipse.ts';
import { shade } from './shade.ts';
import { gloamStalker } from './stalker.ts';

export const SHADES: Readonly<Record<string, CharacterDefinition>> = { shade, gloam_stalker: gloamStalker, lantern_eater: lanternEater, umbral_cultist: umbralCultist, hollow_choir: hollowChoir, eclipse_horror: eclipseHorror };
