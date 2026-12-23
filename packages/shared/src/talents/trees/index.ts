import type { ClassId } from '../../data/types.ts';
import type { TalentDef, TreeDef, TreeId } from '../types.ts';
import { BRIARFOOT, DEADEYE, PACKBOND } from './ranger.ts';
import { CINDERWRIGHT, HEARTHKEEPER, STARLESS } from './mage.ts';
import { BULWARK, RED_HARVEST, STORMBLOOD } from './warrior.ts';

export const TREES: Readonly<Record<ClassId, readonly TreeDef[]>> = {
  warrior: [BULWARK, RED_HARVEST, STORMBLOOD], mage: [CINDERWRIGHT, STARLESS, HEARTHKEEPER], ranger: [DEADEYE, BRIARFOOT, PACKBOND],
};
export const ALL_TREES: readonly TreeDef[] = Object.values(TREES).flat();
export const treeOf = (id: TreeId): TreeDef => ALL_TREES.find((t) => t.id === id)!;

export type TalentInTree = TalentDef & { readonly tree: TreeDef };
export const TALENTS: Readonly<Record<string, TalentInTree>> = Object.fromEntries(ALL_TREES.flatMap((tree) => tree.talents.map((d) => [d.id, { ...d, tree }])));
