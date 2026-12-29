import { ENEMIES } from '../../../data/enemies.ts';
import { REGIONS } from '../../../continent/regions.ts';
import { CAPTAIN_KINDS } from '../../foes.ts';
import { hallById } from '../../halls/list.ts';
import { LIEUTENANT_KINDS } from '../../incidents/foes.ts';
import { FRONT_PLAN } from '../../plan.ts';
import { OLD_ONES } from '../beasts.ts';
import { FRONT_MATERIALS, STEP_RANKS } from '../materials.ts';
import { RARE, RARES, type RareDef } from './stuff.ts';

/** Who has which rare thing on him, and how one says where that is. All of it follows from the lists of the lands. */
const kindOf = (enemy: string): string | undefined => { const k = enemy.replace(/^front:/, ''); return CAPTAIN_KINDS[k] ?? LIEUTENANT_KINDS[k]; };
export function raresOn(enemy: string): readonly RareDef[] {
  const old = OLD_ONES.find((o) => o.enemy === enemy)?.has;
  if (old !== undefined) return RARE[old] ? [RARE[old]!] : [];
  const kind = kindOf(enemy);
  return RARES.filter((r) => (r.from.k === 'foe' ? r.from.who === enemy : r.from.k === 'captain' ? kind !== undefined && (r.from.kinds as readonly string[]).includes(kind) : false));
}
/** What may lie in this hall, by its id. Whoever has cleared it throws for each, at `chance`; the halls say who, and with how many. */
export const hallRares = (hall: string): readonly RareDef[] => RARES.filter((r) => r.from.k === 'hall' && r.from.hall === hall);
export const cacheRares = (): readonly RareDef[] => RARES.filter((r) => r.from.k === 'cache');
/** The fourth step of whatever land: what a mark is fixed with. */
export const BEST_STUFF: readonly string[] = FRONT_MATERIALS.filter((m) => m.needs >= STEP_RANKS[3]).map((m) => m.id);

const list = (v: readonly string[]): string => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} or ${v.at(-1)}`);
/** Of whom one gets it, by name: `land` first, the others only counted. */
export function whoHas(r: RareDef, land?: string): string {
  switch (r.from.k) {
    case 'old': return list(OLD_ONES.filter((o) => o.has === r.id).map((o) => o.draft.name!));
    case 'foe': return ENEMIES[r.from.who as keyof typeof ENEMIES]?.name ?? '';
    case 'cache': return 'An ancient cache';
    case 'hall': return hallById(r.from.hall)?.name ?? '';
    case 'captain': {
      const all = FRONT_PLAN.nodes.filter((n) => n.lord !== undefined && raresOn(`front:${n.lord}`).includes(r)), near = all.filter((n) => n.id.startsWith(`${land}.`)), some = (near.length > 0 ? near : all).slice(0, 3);
      return list(some.map((n) => `${ENEMIES[`front:${n.lord!}` as keyof typeof ENEMIES]!.name} at ${n.name}`));
    }
  }
}
/** One line under it: where to go for it. */
export function whereRare(r: RareDef, land?: string): string {
  const who = whoHas(r, land);
  switch (r.from.k) {
    case 'old': return `${who} has it. There is one of him, in ${list(OLD_ONES.filter((o) => o.has === r.id).map((o) => (REGIONS[o.in as keyof typeof REGIONS]?.name ?? 'a country nobody has named').replace(/^The /, 'the ')))}, and every hour he is somewhere else in it`;
    case 'foe': return `${who}: ${r.from.met}`;
    case 'hall': return `${who}: whoever is there when the last one in it falls may find it, and five find it more easily than one`;
    case 'cache': return `${who}: on the last stone of the way up, once a week`;
    case 'captain': return `On captains who fight like that: ${who || 'nobody one has heard of'}. Whoever is sent after them has it, too`;
  }
}
