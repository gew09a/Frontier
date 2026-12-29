import { cos, hypot, sin } from '../../exact.ts';
import { contRoadDistance, contSlope, regionAt, waterAt } from '../../continent/index.ts';
import type { LandFamily } from '../gear/goods/types.ts';
import { FRONT_PLAN } from '../plan.ts';

/**
 * A camp of one's own: a fire and a bed under a hide, anywhere outside the places. One rests there, cooks what one has shot, works at a bench as good as the one at the portal, and wakes up there. Its light
 * keeps what is small away, and by night something large may come to see whose it is.
 */
export const OWN_CAMP = {
  /** What it is made of, each time: of whatever step one has, the plainest first. */ bill: { hide: 6, timber: 4 } as Readonly<Partial<Record<LandFamily, number>>>,
  /** Then the wind has it. */ lastsMs: 4 * 3_600_000,
  /** Metres from the edge of a place, from the portal, from the road, and from anybody else's. */ place: 45, portal: 95, road: 5, other: 14,
  /** Within so many metres of the fire one has one's breath back: so much of one's health in a second, out of a fight. */ rest: 8, breath: 0.035,
  /** What is small stays out of the light, and forgets whom it was after. */ light: 15,
  /** So much meat makes one roast. */ meat: 2,
  /** Whoever falls within so many metres of it wakes up in it. */ wake: 420,
  /** By night, with the fire burning and somebody there: how often it is seen, how long it takes until then, and from how far it comes. */ seen: 0.6, seenAfterMs: [90_000, 300_000] as const, comes: 62,
} as const;
/** Why not here; null: one may. */
export function whyNoCamp(x: number, z: number, others: readonly { x: number; z: number }[]): string | null {
  if (regionAt(x, z) === null) return 'There is no ground for it here.';
  if (waterAt(x, z)) return 'Everybody would wake up wet.';
  if (hypot(x - FRONT_PLAN.portal.x, z - FRONT_PLAN.portal.z) < OWN_CAMP.portal) return 'There are beds enough at the portal. Go further out.';
  if (FRONT_PLAN.nodes.some((n) => hypot(n.x - x, n.z - z) < n.r + OWN_CAMP.place)) return 'Too close to a place. Somebody would come and ask.';
  if (contRoadDistance(x, z) < OWN_CAMP.road) return 'Not on the road.';
  if (contSlope(x, z, 3) > 0.4) return 'Too steep. One would roll out of bed.';
  if (others.some((o) => hypot(o.x - x, o.z - z) < OWN_CAMP.other)) return 'Somebody else sleeps here already. There is room at his fire.';
  return null;
}
/** The fire a step before him, the bed behind it, its open side to the fire, and the bench beside both. */
export const campSpots = (x: number, z: number, yaw: number): { fire: { x: number; z: number }; bed: { x: number; z: number; yaw: number }; bench: { x: number; z: number; yaw: number }; wake: { x: number; z: number; yaw: number } } => {
  const at = (d: number, a = 0): { x: number; z: number } => ({ x: x + sin(yaw) * d + cos(yaw) * a, z: z + cos(yaw) * d - sin(yaw) * a });
  return { fire: at(2.6), bed: { ...at(5.9), yaw: yaw + Math.PI }, /** Beside the fire, on the other side from where one wakes. */ bench: { ...at(3.4, -3.2), yaw: yaw + Math.PI }, wake: { ...at(2.9, 2.3), yaw: yaw + Math.PI } };
};
export interface WireOwnCamp { readonly x: number; readonly z: number; /** Milliseconds it still stands. */ readonly ms: number; readonly lit: boolean }
