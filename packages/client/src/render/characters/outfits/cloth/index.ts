import type { Family } from '../catalogue.ts';
import { classicCloth } from './classic.ts';
import { astral, magister, runeweave } from './high.ts';
import { rags, vestment, wayfarer } from './low.ts';

export const CLOTH: Readonly<Record<string, Family>> = { classic_cloth: classicCloth(true), novice: classicCloth(false), rags, wayfarer, vestment, magister, runeweave, astral };
