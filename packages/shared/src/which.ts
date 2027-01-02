import type { RegionId } from './continent/api.ts';
import { FRONT_ON } from './frontline/outposts/switch.ts';
import { NEAR_ON } from './frontline/near/switch.ts';
import { NEAR_SHOWN } from './frontline/near/zones.ts';
import { FRONTLINE } from './frontline/world.ts';
import type { WorldDef, WorldId } from './frontline/world.ts';

/**
 * The game has two worlds, and a process plays one of them: a server, a page, a helper thread. A world is a set of
 * data, and most of that is laid out while the modules are loaded, so which one it is has to be said before the first
 * of them is: by WORLD= for a server and its threads, by `frontierWorld` for a page (index.html), by its name for a
 * helper of the page (`helperName`). Whoever says nothing plays the Aldermark, as ever.
 *
 * Tables that belong to countries of the Aldermark ask `isHere`. Nothing else in the old world has to know that
 * there is another one.
 */
export type { WorldDef, WorldId } from './frontline/world.ts';
export { NEAR_SHOWN, NEAR_ZONES, type NearId } from './frontline/near/zones.ts';
export { FRONT_ON } from './frontline/outposts/switch.ts';
export { LAND_HALF, NEAR_ON } from './frontline/near/switch.ts';

export const ALDERMARK: WorldDef = { id: 'aldermark', name: 'The Aldermark', blurb: 'Sixteen countries, and the Host in most of them. Begins in Briarvale.', land: 'The Aldermark', start: ['briarvale_gate', 'hollowdown_town'], countries: null };
export const WORLDS: Readonly<Record<WorldId, WorldDef>> = { aldermark: ALDERMARK, frontline: FRONTLINE };
export const isWorldId = (v: unknown): v is WorldId => typeof v === 'string' && Object.hasOwn(WORLDS, v);

const told = ((): unknown => {
  const g = globalThis as { frontierWorld?: unknown; process?: { env?: Readonly<Record<string, string | undefined>> }; name?: unknown };
  return g.frontierWorld ?? g.process?.env?.WORLD ?? (typeof g.name === 'string' ? /\bworld=(\w+)/.exec(g.name)?.[1] : undefined);
})();
/** What is played here. */
export const WORLD: WorldDef = isWorldId(told) ? WORLDS[told] : ALDERMARK;
/** The Aldermark is played here, with everything that belongs to it. */
export const AT_HOME = WORLD.id === 'aldermark';
/** What a helper thread of this page has to be called, so that it plays the same world. */
export const helperName = (name: string): string => (AT_HOME ? name : `${name} world=${WORLD.id}${FRONT_ON ? ' front=1' : ''}${NEAR_ON ? ' near=1' : NEAR_SHOWN ? ` near=${NEAR_SHOWN}` : ''}`);

const mine = WORLD.countries && new Set<string>(WORLD.countries.map((c) => c.id));
/** Is this a country of the world that is played here? What belongs to any other is left out. */
export const isHere = (country: string): country is RegionId => (mine ? mine.has(country) : true);
