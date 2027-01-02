import type { NodeDef, Spot } from '../types.ts';

/**
 * The smithy of the camp at the portal: a roof with a chimney that smokes, a forge that glows, an anvil before it. That is where things are made, and whoever comes
 * out of the portal is to see it without being told ("FAR more visible and intuitive", the owner, 2 January): so it stands beside the way from there to the banner,
 * its front to whoever comes, with nothing before it. A leaf: no land, no plan, so that the layout of the camp can keep its ground free (layouts/ours.ts).
 */
/** Seen from the banner: right of it, ahead of it, and which way the front looks. */
const AT = [12.2, 7.6, 1.98] as const;
/** What it takes, from the middle of the house: half as wide, half as deep, and so far forward, for there is the room before the anvil. */
export const SMITHY_GROUND = { hx: 6.4, hz: 6.2, ahead: 2.8 } as const;
/** As large as that against any other smithy. */
export const SMITHY_SIZE = 1.3;
const turned = (o: Spot, x: number, z: number): { x: number; z: number } => { const c = Math.cos(o.yaw), s = Math.sin(o.yaw); return { x: o.x + x * c + z * s, z: o.z - x * s + z * c }; };
/** The house itself. Null: nobody comes out of a portal here. */
export const smithyAt = (n: NodeDef): Spot | null => (n.ring === 0 ? { ...turned(n.banner, AT[0], AT[1]), yaw: n.banner.yaw + AT[2] } : null);
/** Something of it, seen from the middle of the house: to its right, and forward out of the door. */
export const atSmithy = (house: Spot, x: number, z: number, yaw = 0): Spot => ({ ...turned(house, x, z), yaw: house.yaw + yaw });
/** The anvil, and where one stands to work. */
export const ANVIL = [-0.3, 5.3] as const;
