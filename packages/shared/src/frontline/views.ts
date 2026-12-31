import { hypot } from '../exact.ts';
import { standing } from './install.ts';

/** What one is meant to see from a place: no tree stands in the line between. From, to, and half the width of what is kept open, in metres on the map. */
const VIEWS: readonly (readonly [x0: number, z0: number, x1: number, z1: number, half: number])[] = [
  // The fall over the Edge, from the portal.
  [-115, -900, -62, -1195, 24],
  // The fortress of Eastgate on its rock: from the road through the marsh, from the road below it, from Eastbrook.
  [1640, 560, 2050, 645, 26], [1665, 745, 2050, 665, 28], [1905, 470, 2010, 560, 26], [2120, 120, 2150, 470, 26],
  // The fall over the upper step and its tarn, and the face over the tarn on the head.
  [40, -2590, 130, -2740, 26], [-1530, -1260, -1575, -1420, 30],
  // The bay with the tarn in the south, and that valley from the head of its terraces. The vale from the terraces in the farmland. The rocks in the sea from the cliff.
  [1310, 2850, 1262, 3010, 26], [1430, 2330, 1470, 2540, 28], [1660, -200, 1850, -130, 30], [-1655, -965, -1622, -880, 20],
];
const STEP = 26;
export const viewsKept = VIEWS.length;
standing('views', () => ({
  structures: [],
  clears: VIEWS.flatMap(([x0, z0, x1, z1, r]) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / STEP); return Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, r })); }),
}));
