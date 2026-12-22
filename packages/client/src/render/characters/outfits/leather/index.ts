import type { Family } from '../catalogue.ts';
import { classicLeather } from './classic.ts';

export const LEATHER: Readonly<Record<string, Family>> = { classic_leather: classicLeather(true), woodsman: classicLeather(false) };
