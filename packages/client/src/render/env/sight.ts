import { growBlades } from './blades.ts';

/**
 * From where the things of a land are looked at, and what time it is for them. Written once a frame by the land one is in, before anything is
 * drawn. Everything that has a plain shape for further off, or none at all beyond some distance, goes by this one eye: only so do two shapes
 * of the same tree give way to each other in the same place (quickBatch.ts, continent/woods.ts).
 */
export const sight = { x: 0, y: 0, z: 0, /** Seconds. */ now: 0 };
export function lookFrom(p: { readonly x: number; readonly y: number; readonly z: number }, dt: number): void { sight.x = p.x; sight.y = p.y; sight.z = p.z; sight.now += dt; growBlades(dt); }

/** Over how many metres before `lod` the full shape gives way to the plain one, and over how many before `hide` the plain one to nothing. */
export const giveWay = (lod: number): number => Math.min(16, Math.max(4, lod * 0.25));
export const goAway = (hide: number): number => Math.min(120, Math.max(6, hide * 0.2));
/** The same for shaders, where the card takes over what the model leaves (continent/woods.ts). */
export const GO_AWAY_GLSL = (hide: string): string => `clamp( ${hide} * 0.2, 6.0, 120.0 )`;
/** What comes too late comes up within so many seconds. */
export const COMES_S = 0.7;
