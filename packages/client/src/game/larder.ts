import { AT_HOME, BRIARVALE, ENEMIES, regionAt, type EnemyId, type ZoneId } from '@frontier/shared';
import { FRONT_PLAN, landOf, wornBy } from '@frontier/shared/frontline';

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
/** One kind, and what it has on where that is not always the same. `npc:`: somebody of ours. */
export type Kind = EnemyId | `npc:${string}`;
type Stock = Kind | `${Kind}|${string}`;
/** The Host is everywhere. */
const HOST = 'host:';

/** In every camp, and nobody has made models of them: ours of them are made before one gets there. */
const CAMP: readonly Kind[] = ['npc:folk_child', 'npc:front_ox', 'npc:front_ox_dark', 'npc:mount_horse_brown', 'npc:mount_horse_grey'];
/** Of the second world: soldiers, by how many there are of each, in the colours of the land one is in and with more or less on. */
const SOLDIERS: readonly EnemyId[] = ['front:spear', 'front:axe', 'front:slinger', 'front:hound', 'front:singer', 'front:militia', 'front:caller', 'front:hand', 'front:breaker', 'front:shield', 'front:elder', 'front:dog', 'front:elf_spear', 'front:dwarf_axe', 'front:elf_sling', 'front:dwarf_spear'] as EnemyId[];
function soldiersAt(x: number, z: number): Stock[] {
  const land = landOf(FRONT_PLAN.nodes.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b)).id);
  return [...new Set([1, 0, 2].flatMap((much) => SOLDIERS.map((k): Stock => `${k}|${wornBy(FRONT_PLAN, land, k, much).kit}`)))];
}

function kindsAt(zone: ZoneId, x: number, z: number): Stock[] {
  if (zone === 'briarvale') return [...new Set([...BRIARVALE.spawns].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).map((s) => s.enemy))];
  if (zone !== 'continent') return [];
  if (!AT_HOME) return [...CAMP, ...soldiersAt(x, z)];
  const region = `${regionAt(x, z)}:`, all = Object.keys(ENEMIES) as EnemyId[];
  return [...all.filter((id) => id.startsWith(region)), ...all.filter((id) => id.startsWith(HOST))];
}

/**
 * Whoever has a model somebody made by hand (render/models) need not be made, only fetched. `ahead`: these will be wanted, the first of them soonest. `waits`: his is on its way, so
 * leave him for later; if it does not come, he is made as ever.
 */
export interface Fetched { ahead(all: readonly (readonly [kind: Kind, kit?: string])[]): void; waits(kind: Kind, kit?: string): boolean }

export function createLarder(where: () => { zone: ZoneId; x: number; z: number } | null, make: (kind: Kind, kit?: string) => void, fetched: Fetched | null = null): Larder {
  const made = new Set<Stock>();
  let queue: Stock[] = [], here = '', frame = 0;
  const look = (): void => {
    const at = where(), name = at ? `${at.zone}/${at.zone === 'continent' ? regionAt(at.x, at.z) : ''}` : '';
    if (name === here) return;
    here = name;
    const all = at ? kindsAt(at.zone, at.x, at.z) : [];
    fetched?.ahead(all.map(apart)); queue = all.filter((k) => !made.has(k));
  };
  const apart = (k: Stock): [Kind, string?] => k.split('|') as [Kind, string?];
  /** False: all that are left are on their way. */
  const one = (): boolean => {
    const i = fetched ? queue.findIndex((q) => !fetched.waits(...apart(q))) : 0; if (i < 0) return false;
    const k = queue.splice(i, 1)[0]!;
    made.add(k);
    // Whoever cannot be made will say so when he is met.
    const [kind, kit] = apart(k);
    try { make(kind, ...(kit ? [kit] as const : [])); } catch { /* see Actors.build */ }
    return true;
  };
  return {
    work(ms) { look(); for (const stop = performance.now() + ms; queue.length > 0 && performance.now() < stop;) if (!one()) return true; return queue.length === 0; },
    idle() { if (++frame % EVERY !== 0) return; look(); if (queue.length > 0) one(); },
  };
}
