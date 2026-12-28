import { apart, levelWith, onSheet, type MoveMode, type ZoneDef } from '@frontier/shared';

/**
 * How far off somebody is, and whether something of mine gets there: reckoned as the server does it (sim/combat/rules.ts), or the
 * bar would light up under a bridge for whoever stands on it. What is drawn is where he truly is; how far that is, his floor says as well.
 */
interface Body { readonly x: number; readonly y: number; readonly z: number; readonly sheet?: number; readonly mode?: MoveMode; readonly net: { readonly x: number; readonly z: number; readonly alt?: number | null } }
const placed = (e: Body): { x: number; y: number; z: number; mode?: MoveMode } => ({ x: onSheet(e.x, e.sheet), y: e.y, z: e.z, ...(e.mode === undefined ? {} : { mode: e.mode }) });

/** From my middle to his. Closest of what is drawn and what the server last said: being generous here only costs a refusal. */
export function between(me: Body, e: Body): number {
  const at = placed(me), to = placed(e), d = apart(to, at); return Math.min(d, apart({ ...to, x: e.net.x, y: e.net.alt ?? e.y, z: e.net.z }, at));
}
/** Is his floor one my blow gets to? A shot goes wherever I can see. `zone`: the one we are both in. */
export const levelIn = (zone: Pick<ZoneDef, 'floors'> | null, range: number, me: Body, e: Body): boolean => levelWith(!!zone?.floors, range, me.y, e.y);
