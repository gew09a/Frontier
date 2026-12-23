import { VALE_THINGS, type ThingDef, type ThingId } from '../vale/things.ts';
import { BOOKS } from './books.ts';

/** What quests send people to, everywhere. */
export const THINGS: Readonly<Record<ThingId, ThingDef>> = { ...VALE_THINGS, ...Object.assign({}, ...BOOKS.map((b) => b.things)) as Record<ThingId, ThingDef> };
