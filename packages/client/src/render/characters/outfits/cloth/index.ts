import type { Family } from '../catalogue.ts';
import { classicCloth } from './classic.ts';

export const CLOTH: Readonly<Record<string, Family>> = { classic_cloth: classicCloth(true), novice: classicCloth(false) };
