import { GROWTH, type GrowthKind } from '@frontier/shared';
import { boulder } from '../nature.ts';
import { AUTUMN, OAK, NEEDLES, SICKLY, bush, deadTree, distantPine, distantTree, pine, tree } from '../trees.ts';
import type { Prop } from '../prop.ts';
import type { Level, WildEntry } from './types.ts';

/** Something of the right size where a model is still missing. */
const NEEDLE: ReadonlySet<string> = new Set(['spruce', 'larch', 'snowfir', 'seapine', 'stormpine', 'redwood', 'juniper', 'bogcypress']), DEAD: ReadonlySet<string> = new Set(['gloamtree', 'blighttree', 'burnttree', 'petrified', 'drythorn']);
const ROCKS: ReadonlySet<string> = new Set(['stump', 'log', 'crag', 'tor', 'menhir', 'snowrock', 'seastack', 'basalt', 'karst', 'mesarock', 'hoodoo', 'termite', 'iceblock', 'serac', 'saltpillar', 'lavarock', 'lavaspire', 'crystal', 'riftrock', 'fulgurite', 'coral', 'dragonrib', 'dragonskull', 'vertebra', 'tusk']);
const wood = (h: number, look: 'broad' | 'needle' | 'dead', v: number, l: Level): Prop => {
  if (l === 2) return look === 'needle' ? distantPine(NEEDLES, 500 + v) : distantTree(v === 1 ? AUTUMN : OAK, 520 + v, look === 'dead');
  return look === 'needle' ? pine(h, 60 + v, NEEDLES, l) : look === 'dead' ? deadTree(h, 80 + v, 0.4, l) : tree(h, 40 + v, v === 1 ? AUTUMN : SICKLY, 0.5, l);
};
export const growthStandIn = (k: GrowthKind): WildEntry => ({ variants: 3, build: (v, l) => (ROCKS.has(k) ? boulder(GROWTH[k].r, GROWTH[k].h, 90 + v, 0) : wood(GROWTH[k].h, NEEDLE.has(k) ? 'needle' : DEAD.has(k) ? 'dead' : 'broad', v, l)) });
export const dressStandIn = (): WildEntry => ({ variants: 3, build: (v, l) => bush(0.7, 300 + v, OAK, l ? 1 : 0) });
