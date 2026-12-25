import { BRIARVALE, ENEMIES, regionAt, type EnemyId, type ZoneId } from '@frontier/shared';

/**
 * Bodies of whoever lives here, made before one meets them. The first wolf of a country takes ten times as long as a picture may;
 * all the others are copies. So the kinds of the country are made behind the cover, those near by first, and what is left over one
 * at a time while one walks.
 */
export interface Larder {
  /** Goes on for about so many ms. True: everybody who lives here has been made. */
  work(ms: number): boolean;
  /** Called once a picture: one kind, now and then. */
  idle(): void;
}

/** Pictures between two of them while somebody plays. */
const EVERY = 40;
/** The Host is everywhere. */
const HOST = 'host:';

function kindsAt(zone: ZoneId, x: number, z: number): EnemyId[] {
  if (zone === 'briarvale') return [...new Set([...BRIARVALE.spawns].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).map((s) => s.enemy))];
  if (zone !== 'continent') return [];
  const region = `${regionAt(x, z)}:`, all = Object.keys(ENEMIES) as EnemyId[];
  return [...all.filter((id) => id.startsWith(region)), ...all.filter((id) => id.startsWith(HOST))];
}

export function createLarder(where: () => { zone: ZoneId; x: number; z: number } | null, make: (kind: EnemyId) => void): Larder {
  const made = new Set<EnemyId>();
  let queue: EnemyId[] = [], here = '', frame = 0;
  const look = (): void => {
    const at = where(), name = at ? `${at.zone}/${at.zone === 'continent' ? regionAt(at.x, at.z) : ''}` : '';
    if (name === here) return;
    here = name;
    queue = at ? kindsAt(at.zone, at.x, at.z).filter((k) => !made.has(k)) : [];
  };
  const one = (): void => {
    const k = queue.shift()!;
    made.add(k);
    // Whoever cannot be made will say so when he is met.
    try { make(k); } catch { /* see Actors.build */ }
  };
  return {
    work(ms) { look(); for (const stop = performance.now() + ms; queue.length > 0 && performance.now() < stop;) one(); return queue.length === 0; },
    idle() { if (++frame % EVERY !== 0) return; look(); if (queue.length > 0) one(); },
  };
}
