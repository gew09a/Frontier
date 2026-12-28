import { VALE_THINGS, type ThingDef, type ThingId } from '../vale/things.ts';
import { ARMS_THINGS } from '../frontline/gear/arms.ts';
import { CHORUS_THINGS } from '../frontline/gear/chorus.ts';
import { AT_HOME } from '../which.ts';
import { BOOKS } from './books.ts';

/** What quests send people to, everywhere. */
export const THINGS: Readonly<Record<ThingId, ThingDef>> = { ...VALE_THINGS, ...Object.assign({}, ...BOOKS.map((b) => b.things)) as Record<ThingId, ThingDef>, ...(AT_HOME ? {} : { ...ARMS_THINGS, ...CHORUS_THINGS }) };
