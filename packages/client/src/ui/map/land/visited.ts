import { AT_HOME, REGION_IDS, regionAt, wayById, type RegionId } from '@frontier/shared';

/** Which countries somebody has set foot in. The browser remembers it per character; a waystone one has touched says the same. */
const KEY = 'frontier.visited.';

export interface Visited { has(r: RegionId): boolean; /** Look where I stand. True when that is a new country. */ step(who: string, x: number, z: number, ways: ReadonlySet<string>): boolean }

export function createVisited(store: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()): Visited {
  let known = new Set<RegionId>(), name = '', stones = -1;
  const load = (who: string): void => {
    name = who; stones = -1;
    const text = store?.getItem(KEY + who) ?? '';
    known = new Set(text.split(',').filter((r): r is RegionId => (REGION_IDS as readonly string[]).includes(r)));
  };
  return {
    // The second world is small, and its war is read off the map: nothing of it is blank.
    has: (r) => !AT_HOME || known.has(r),
    step(who, x, z, ways) {
      if (who !== name) load(who);
      const before = known.size, here = regionAt(x, z);
      if (here) known.add(here);
      if (ways.size !== stones) { stones = ways.size; for (const id of ways) { const s = wayById(id); if (s) known.add(s.region); } }
      if (known.size === before) return false;
      try { store?.setItem(KEY + who, [...known].join()); } catch { /* A full or forbidden store only means that the fog is back tomorrow. */ }
      return true;
    },
  };
}
function safeStorage(): Storage | null { try { return window.localStorage; } catch { return null; } }
