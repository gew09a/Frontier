import { cos, hypot, sin } from '../exact.ts';
import { contSlope, regionAt } from '../continent/index.ts';
import { ENEMIES, type EnemyId } from '../data/enemies.ts';
import { hashString } from '../rng.ts';
import { CROWD, fightsOf } from './archetypes.ts';
import { sentAfter } from './author.ts';
import { footing } from './back.ts';
import { afootIn } from './foot.ts';
import { RING_M, toEntry } from './entry.ts';
import { dry, type Spot } from './ground.ts';
import { reachIn } from './outline.ts';
import type { RealmSpawn, RegionPlan } from './plan.ts';

/**
 * The world is meant to be played alone, at every level: whoever is in company gets more to do, and not the only way through. So in the
 * open whoever attacks stands alone, and pairs belong to those who let people pass and do not mind what happens to a neighbour. What
 * a fight is, says `fightsOf` (archetypes.ts); the open country asks here, and so do the camps, guards and patrols of the authors.
 */
const small = (id: EnemyId): boolean => ENEMIES[id]?.small === true;
/** The same people, as so many fights. */
export const oneByOne = (who: readonly EnemyId[]): EnemyId[][] => fightsOf(who, small);
/** One of the fights in this pack, by a throw of the dice between 0 and 1; only of those who may stand here, if any may. */
export function oneOf(who: readonly EnemyId[], luck: number, may: (one: readonly EnemyId[]) => boolean = () => true): readonly EnemyId[] { const each = oneByOne(who), here = each.filter(may), all = here.length ? here : each; return each.length < 2 ? who : all[Math.min(all.length - 1, Math.floor(luck * all.length))]!; }

/** Metres from the fire to whoever keeps watch, and from somebody with a name to their guard: a call for help or a spell that goes round does not carry so far. */
const WATCH = [19, 21, 23, 26, 29, 33], GUARD = [28, 31, 34, 38, 42];
/** Between two who attack; from others of this country; and as steep as a camp may lie. */
const APART_M = 17, FLAT = 0.6;
/** Whoever has left a camp is numbered from here: camps of a plan count from one, those of the open country from 100 000. */
const WATCHES = 50_000;

/**
 * Camps of two, guards of somebody with a name, and patrols, taken apart: one sits by the fire, the other keeps watch where one can get at
 * each of them without the other. Three and more stay together: that is a camp, and whoever is sent into it is told to bring somebody
 * (author.ts), unless a quest sends people there alone, after just these. Where there is no room for a watch they stay and let people pass.
 * Done whenever a plan is unpacked, like `standBack`: whoever writes a country need not think of it, and an older bake gives the same world.
 */
export function standAlone(plan: Pick<RegionPlan, 'region' | 'book' | 'spawns' | 'safe' | 'people' | 'wakes' | 'places' | 'structures' | 'entry'>): readonly RealmSpawn[] {
  const groups = new Map<number, RealmSpawn[]>(), out = [...plan.spawns], index = new Map(out.map((s, i) => [s, i])), { quiet, free } = footing(plan), reached = afootIn(plan.region);
  for (const s of plan.spawns) { const l = groups.get(s.camp); if (l) l.push(s); else groups.set(s.camp, [s]); }
  let camp = WATCHES;
  for (const list of groups.values()) {
    if (list.every((s) => s.mild)) continue;
    const name = list.find((s) => s.named), fights = fightsOf(name ? [name, ...list.filter((s) => s !== name)] : list, (s) => small(s.enemy)), { route, area: home } = list[0]!;
    if (fights.length < 2 || (fights.length >= CROWD && !name && !route && !(home && sentAfter(plan.book, home, list.map((s) => s.enemy))))) continue;
    const x0 = name?.x ?? list.reduce((a, s) => a + s.x, 0) / list.length, z0 = name?.z ?? list.reduce((a, s) => a + s.z, 0) / list.length, turn = (hashString(`${plan.region} watch ${list[0]!.camp}`) % 628) / 100;
    const area = home ? plan.places.get(home) : null, deep = area ? Math.max(1.05, reachIn(area.outline, x0, z0)) : 0, mine = new Set(fights.slice(1).flat().map((s) => index.get(s)!));
    // Along the way in it is the weaker the nearer (entry.ts): nobody moves up to it for a better view.
    const way = Math.min(RING_M, toEntry(plan.entry, x0, z0) + 4);
    fights.slice(1).forEach((fight, k) => {
      const own = camp++, put = (to: (s: RealmSpawn) => Partial<RealmSpawn>): void => { for (const s of fight) { const i = index.get(s)!; out[i] = { ...s, ...to(s) }; mine.delete(i); } };
      // The second of a patrol sets out from the other end; a third one goes along and lets people pass.
      if (route) { const back = [...route].reverse(), at = back[0]!; put((s) => (k === 0 ? { camp: own, route: back, x: at.x + s.x - x0, z: at.z + s.z - z0 } : { mild: true })); return; }
      const good = (x: number, z: number): boolean => dry(x, z) && regionAt(x, z) === plan.region && contSlope(x, z, 3) <= FLAT && reached(x, z) && (!area || reachIn(area.outline, x, z) <= deep) && quiet(x, z) && free(x, z) && toEntry(plan.entry, x, z) >= way && !out.some((o, i) => !mine.has(i) && hypot(o.x - x, o.z - z) < APART_M);
      let spot: Spot | null = null;
      for (const r of name ? GUARD : WATCH) for (let i = 0; i < 14 && !spot; i++) { const a = turn + k * 2.1 + i * 2.4, x = x0 + sin(a) * r, z = z0 + cos(a) * r; if (good(x, z)) spot = { x, z }; }
      const cx = fight.reduce((a, s) => a + s.x, 0) / fight.length, cz = fight.reduce((a, s) => a + s.z, 0) / fight.length, at = spot;
      put((s) => (at ? { camp: own, x: at.x + s.x - cx, z: at.z + s.z - cz } : { mild: true }));
    });
  }
  return out;
}
