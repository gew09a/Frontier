import { TOWN, collisionOf } from '@frontier/shared';
import { createStreets, type Streets } from '../day/streets.ts';

/** The streets of Larkwell (world/day/streets.ts). One for all: the houses are the same in every world. */
const BODY = 0.44;
let streets: Streets | null = null;
export const larkwell = (): Streets => (streets ??= createStreets(TOWN.x, TOWN.z, 60, (x, z) => collisionOf().free(x, z, BODY)));
/** Get to know the way there before anybody needs it. True if that was work. */
export function learnWay(x: number, z: number): boolean { const s = larkwell(); if (s.knows(x, z)) return false; s.study(x, z, Infinity); return true; }
export const nextStep: Streets['next'] = (x, z, toX, toZ) => larkwell().next(x, z, toX, toZ);
