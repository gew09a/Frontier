import { hypot } from '../exact.ts';
import { standing } from './install.ts';

/** What one is meant to see from a place: no tree stands in the line between. From, to, and half the width of what is kept open, in metres on the map. */
const VIEWS: readonly (readonly [x0: number, z0: number, x1: number, z1: number, half: number])[] = [
  // The fall over the Edge, from the portal.
  [-115, -900, -62, -1195, 24],
];
const STEP = 26;
export const viewsKept = VIEWS.length;
standing('views', () => ({
  structures: [],
  clears: VIEWS.flatMap(([x0, z0, x1, z1, r]) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / STEP); return Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, r })); }),
}));
