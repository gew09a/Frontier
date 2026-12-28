import { hypot } from '../exact.ts';
import { sizeOf } from './boxes.ts';
import type { Ground } from './grounds.ts';
import { COAST } from './hearts/coast.ts';
import { DOWNS } from './hearts/downs.ts';
import { DUNES } from './hearts/dunes.ts';
import { FEN } from './hearts/fen.ts';
import { CINDER } from './hearts/cinder.ts';
import { CROWN } from './hearts/crown.ts';
import { WYRM } from './hearts/wyrm.ts';
import { RIFT } from './hearts/rift.ts';
import { FROST } from './hearts/frost.ts';
import { GLOAM } from './hearts/gloam.ts';
import { JADE } from './hearts/jade.ts';
import { MARCH } from './hearts/march.ts';
import { PALE } from './hearts/pale.ts';
import { REACH } from './hearts/reach.ts';
import { VELDT } from './hearts/veldt.ts';
import { WOOD } from './hearts/wood.ts';

/** Where the large thing is going to stand its author may put what he likes: it is left out here, so that the two never argue. */
const seated = <T extends Record<string, Ground>>(all: T): T => Object.fromEntries(Object.entries(all).map(([name, g]): [string, Ground] => {
  const { seat } = g; if (!seat) return [name, g];
  const clear = (x: number, z: number, r: number): boolean => seat.every(([sx, sz, sr]) => hypot(x - sx, z - sz) > sr + r);
  return [name, { ...g, ...(g.crew ? { crew: g.crew.filter(([x, z]) => clear(x, z, 1)) } : {}), pieces: (r, h) => g.pieces(r, h).filter(([k, x, z, , s = 1]) => { const f = sizeOf(k, s); return clear(x, z, Math.min(f.hx, f.hz) + 0.25); }), ...(g.trees ? { trees: (r) => g.trees!(r).filter(([, x, z]) => clear(x, z, 1.4)) } : {}) }];
})) as T;
/**
 * The one thing a place is known for, and nobody else has: laid by hand, eighty to a hundred metres of it, near the middle.
 * An author gives it to an area with `heart`. What the blurb on the map promises stands here. One file for each country.
 */
export const HEARTS = seated({ ...DOWNS, ...FEN, ...WOOD, ...COAST, ...REACH, ...MARCH, ...VELDT, ...JADE, ...DUNES, ...FROST, ...GLOAM, ...PALE, ...CINDER, ...CROWN, ...WYRM, ...RIFT }) satisfies Record<string, Ground>;
export type HeartName = keyof typeof HEARTS;
