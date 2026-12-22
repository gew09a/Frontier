import { isReservedName, lookOf } from '../names.ts';

/** What a steward may call a place. Everybody will read it on a map, so it is held to the rules for people's names, and one more. */
export const TOWN_NAME_MIN = 3, TOWN_NAME_MAX = 24;
const SHAPE = /^\p{L}[\p{L}' -]*\p{L}$/u;
export const tidyTownName = (s: string): string => s.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
/** A reason why not, or null. `taken`: how the names of all other places look. */
export function townNameProblem(name: string, taken: ReadonlySet<string>): string | null {
  if (name.length < TOWN_NAME_MIN || name.length > TOWN_NAME_MAX) return `Between ${TOWN_NAME_MIN} and ${TOWN_NAME_MAX} letters, please. Somebody has to carve it.`;
  if (!SHAPE.test(name) || /[' -]{2}/.test(name)) return 'Letters, and between them spaces, hyphens and apostrophes.';
  if (isReservedName(name)) return 'That name belongs to the world already.';
  if (taken.has(lookOf(name))) return 'There is a place called that, or as good as.';
  return null;
}
export const townNameLook = (name: string): string => lookOf(name);
