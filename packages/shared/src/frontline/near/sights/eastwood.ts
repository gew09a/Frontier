import { contHeight, waterAt } from '../../../continent/index.ts';
import type { Structure, StructureKind } from '../../../frontier/layout.ts';
import type { Collider } from '../../../world.ts';
import { EASTWOOD_SEATS } from './eastwoodLaid.ts';
import { before, seatClears, seatSolids, type Seat, type Sights } from './types.ts';

/**
 * Eastwood Vale: autumn all year in a bowl of grey rock. Over its far wall the Long Fall comes down, four hundred metres, and one sees it from the gate on. The main road goes over the river on the back of a living oak; and on the rock that stands
 * alone in the wood lies what is left of the kings' hunting lodge, with the antlers of a stag nobody would have believed in over its gate.
 */
export const EASTWOOD_AT = { x: 4800, z: 0 } as const;
const spot = (x: number, z: number): { x: number; z: number } => ({ x: EASTWOOD_AT.x + x, z: EASTWOOD_AT.z + z });
/** She stands where the land has a bridge: it is not drawn, she is (client/src/render/env/continent/bridges.ts asks `grownOver`). */
export const OAK: Seat = EASTWOOD_SEATS[0]!;
export const grownOver = (x: number, z: number): boolean => Math.hypot(x - OAK.x, z - OAK.z) < 6;
/** Where the water goes over the edge (about; the page finds the edge itself), which way out of the wall is, and how high the pool lies. */
export const LONG_FALL = { ...spot(1222, -1868), out: [-0.1, 0.995] as const, pool: 181, half: 13 } as const;
/** The land's own painter of falls leaves this one alone (env/continent/falls.ts). */
export const ownFall = (x: number, z: number): boolean => Math.hypot(x - LONG_FALL.x, z - LONG_FALL.z) < 60;
/** The lodge: its middle, its gate looks east, to where the way comes up. `s`: how much larger it stands there than it is drawn, sixty metres long. */
export const LODGE = { ...spot(500, 62), yaw: Math.PI / 2, s: 1.4 } as const;

/** What stands in the way of the lodge, in its own axes (its length is x, its gate at +z), as it is drawn: middle and half the size. */
const WALLS: readonly (readonly [x: number, z: number, hx: number, hz: number])[] = [[0, -11.5, 31, 1.1], [-31, 0, 1.1, 11.5], [31, 0, 1.1, 11.5], [-18.5, 11.5, 12.5, 1.1], [18.5, 11.5, 12.5, 1.1], [-7.2, 15.5, 2.8, 3.2], [7.2, 15.5, 2.8, 3.2]];
/** Along the main road between the oak and the crossroads: metres along it, beside it, turned away from it, what. Who lived there burned charcoal and felled for the kings; the Vhar have the place now. */
const HAMLET: readonly (readonly [StructureKind, number, number, number])[] = [
  ['lodge', 96, 15, 0], ['cottage', 116, -14, 0], ['longhouse', 134, 16, 4], ['cottage', 150, -15, -6], ['storehouse', 168, 17, 0], ['cottage', 186, -14, 5], ['ruin_house', 204, 15, 0], ['lodge', 222, -17, 0], ['cottage', 240, 16, -4], ['ruin_house', 258, -15, 8], ['smithy', 276, 15, 0], ['cottage', 292, -16, 0],
  ['cord_wood', 106, 10, 0], ['log_pile', 126, -9, 0], ['cord_wood', 160, 10, 0], ['clamp', 176, 32, 0], ['clamp', 194, 36, 0], ['drawn_clamp', 208, 31, 0], ['campfire', 142, -11, 0], ['campfire', 214, 9, 0], ['cart', 232, -9, 60], ['pelt_rack', 102, 23, 0],
  ['vhar_banner', 88, 7, 90], ['vhar_banner', 88, -7, 90], ['vhar_mast', 180, 9, 90], ['vhar_cages', 250, 8, 0], ['vhar_torch', 128, 7, 0], ['vhar_torch', 200, -7, 0], ['vhar_torch', 268, 7, 0], ['vhar_mask', 300, -7, 90], ['vhar_mask', 300, 7, 90],
];
const ROAD = { from: spot(-560, -130), to: spot(-150, 150) };
/** At both ends of the oak, and before the lodge: in their own axes. */
const AT_OAK: readonly (readonly [StructureKind, number, number, number])[] = [['vhar_banner', 24, 6.5, 90], ['vhar_torch', 25, -6, 0], ['vhar_mask', -47, 9, -90], ['vhar_banner', -47, -9, -90]];
const AT_LODGE: readonly (readonly [StructureKind, number, number, number])[] = [['vhar_banner', -12, 24, 0], ['vhar_banner', 12, 24, 0], ['vhar_torch', -5.5, 21, 0], ['vhar_torch', 5.5, 21, 0], ['campfire', 0, 1, 0], ['campfire', -17, -2, 0], ['long_table', 12, -3, 0], ['long_table', -9, 4, 0], ['vhar_shackles', 20, 20, 20], ['vhar_hide', -21, 19, 0]];

export function eastwoodSights(): Sights {
  const out: Structure[] = [], dx = ROAD.to.x - ROAD.from.x, dz = ROAD.to.z - ROAD.from.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, put = (kind: StructureKind, x: number, z: number, yaw: number): void => {
    if (waterAt(x, z) || Math.hypot(contHeight(x + 4, z) - contHeight(x - 4, z), contHeight(x, z + 4) - contHeight(x, z - 4)) > 3.4) return; out.push({ kind, x, z, yaw, s: 1, seed: out.length * 37 + 11 });
  };
  // Doors look to the road.
  for (const [kind, along, beside, turned] of HAMLET) put(kind, ROAD.from.x + ux * along + uz * beside, ROAD.from.z + uz * along - ux * beside, Math.atan2(-uz * Math.sign(beside), ux * Math.sign(beside)) + (turned * Math.PI) / 180);
  for (const [kind, a, b, turned] of AT_OAK) { const p = before(OAK, a, b); put(kind, p.x, p.z, OAK.yaw + (turned * Math.PI) / 180); }
  for (const [kind, a, b, turned] of AT_LODGE) { const p = before(LODGE, a * LODGE.s, b * LODGE.s); put(kind, p.x, p.z, LODGE.yaw + (turned * Math.PI) / 180); }
  const walls = WALLS.map(([a, b, hx, hz]): Collider => ({ k: 'box', ...before(LODGE, a * LODGE.s, b * LODGE.s), hx: hx * LODGE.s, hz: hz * LODGE.s, yaw: LODGE.yaw, h: 16 }));
  return { structures: out, clears: [...seatClears(OAK), { x: LODGE.x, z: LODGE.z, r: 58 }, { ...before(LODGE, 0, 66), r: 34 }, { ...before(LODGE, 0, 110), r: 26 }, ...[-20, 0, 20].map((a) => ({ ...before(OAK, a, 0), r: 9 })), ...([[-34, 34, 30], [4, 30, 26], [30, 34, 26], [0, 70, 34], [-36, -32, 26], [4, -32, 26], [30, -30, 20]] as const).map(([a, b, r]) => ({ ...before(OAK, a, b), r })), ...out.map(({ x, z, kind }) => ({ x, z, r: /^vhar|campfire|cart|rack/.test(kind) ? 2.5 : 8 }))], solids: [...seatSolids(OAK, 30), ...walls] };
}
