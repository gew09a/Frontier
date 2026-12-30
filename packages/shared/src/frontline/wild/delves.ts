import { biomeAt, contHeight, regionAt } from '../../continent/index.ts';
import { ASKS, FRONT_CAVES, CAVE_KINDS, type CaveKind, type DelveDef, type DelvePlan } from './caves.ts';
import { natureOf, wildPower } from './natures.ts';
import type { Nature } from './types.ts';

/** A cave as somebody finds it: what sort it is, for how many, how strong. Asked once the land is there. */
export interface Delve { readonly def: DelveDef; readonly plan: DelvePlan; readonly nature: Nature; readonly kind: CaveKind; /** It is made for so many. */ readonly people: 1 | 2 | 3; /** In power. */ readonly power: number }
/** Whoever has cleared one finds its hoard filled again after so long; whoever sits on it is back much sooner, and has little on him. */
export const DELVE = { againMs: 8 * 3_600_000, lastBackMs: 12 * 60_000, backMs: 15 * 60_000, /** For one up to here, for two up to there, beyond it for three (power). */ one: 119, two: 141, /** So much more than the country over it. */ more: 4 } as const;
const natureAt = (w: DelveDef['wild']): Nature => w.cave ?? natureOf(regionAt(w.x, w.z) ?? '', biomeAt(w.x, w.z));
ASKS.wet = (w) => CAVE_KINDS[natureAt(w)].wet === true;
let known: { of: number; all: readonly Delve[] } | null = null;
export function theDelves(): readonly Delve[] {
  // Another land has another height at the first of them: then all is asked again.
  const of = FRONT_CAVES.length ? contHeight(FRONT_CAVES[0]!.wild.x, FRONT_CAVES[0]!.wild.z) : 0;
  if (known?.of !== of) known = { of, all: FRONT_CAVES.map((def): Delve => {
    const { x, z } = def.wild, country = regionAt(x, z) ?? '', nature = natureAt(def.wild), power = Math.round(wildPower(x, z, country)) + DELVE.more;
    return { def, plan: def.plan(contHeight), nature, kind: CAVE_KINDS[nature], people: power <= DELVE.one ? 1 : power <= DELVE.two ? 2 : 3, power };
  }) };
  return known.all;
}
export const delveById = (id: string): Delve | undefined => theDelves().find((d) => d.def.id === id);
export const FOR_SO_MANY = ['', 'for 1 player', 'for 2 players', 'for 3 players'] as const;
