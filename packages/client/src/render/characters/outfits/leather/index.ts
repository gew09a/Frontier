import type { Family } from '../catalogue.ts';
import { classicLeather } from './classic.ts';
import { scaled, stalker, wyrmhide } from './high.ts';
import { hide, scout, trapper } from './low.ts';

export const LEATHER: Readonly<Record<string, Family>> = { classic_leather: classicLeather(true), woodsman: classicLeather(false), hide, trapper, scout, stalker, scaled, wyrmhide };
