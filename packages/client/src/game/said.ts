import { WORLD, type WorldId } from '@frontier/shared';

/**
 * What the server of a world says of it in /api/config and a page has to know before its first module runs, because shaders, plans and the words of quests are laid out by then. So the page
 * remembers it for the next time, for each world by itself; index.html reads it. Nothing said: nothing of it is on. A leaf: materials ask it as well.
 */
export interface Said { /** The front as camps that move. */ front?: boolean; /** The art team's trees, plants and buildings. */ land?: boolean; /** Our own bodies, also where there are the art team's. */ old?: boolean; /** The zones round the coast can be walked into. */ near?: boolean }
const KEY = 'frontier.said', all = (globalThis as { frontierSaid?: Partial<Record<WorldId, Said>> }).frontierSaid ?? {};
/** With what this page was laid out. */
export const said = (): Said => all[WORLD.id] ?? {};
/** The same for the same, whatever else a server says. */
export const wordsOf = (s: Said): string => JSON.stringify([s.front === true, s.land === true, s.old === true, ...(s.near ? [true] : [])]);
/** False: nothing can be kept here. */
export function remember(id: WorldId, { front = false, land = false, old = false, near = false }: Said): boolean {
  try {
    const kept = (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Partial<Record<WorldId, Said>>, s = { front, land, old, ...(near ? { near } : {}) };
    if (!kept[id] || wordsOf(kept[id]) !== wordsOf(s)) localStorage.setItem(KEY, JSON.stringify({ ...kept, [id]: s }));
    return true;
  } catch { return false; }
}
