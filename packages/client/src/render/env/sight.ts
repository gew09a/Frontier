import { growBlades } from './blades.ts';

/**
 * From where the things of a land are looked at, and what time it is for them. Written once a frame by the land one is in, before anything is
 * drawn. Everything that has a plain shape for further off, or none at all beyond some distance, goes by this one eye: only so do two shapes
 * of the same tree give way to each other in the same place (quickBatch.ts, continent/woods.ts).
 */
export const sight = { x: 0, y: 0, z: 0, /** Seconds. */ now: 0, /** A cover hides the land: nobody sees what comes now. */ covered: true };
/** The same clock for shaders. */
export const sightUniforms = { uNow: { value: 0 } };
export function lookFrom(p: { readonly x: number; readonly y: number; readonly z: number }, dt: number): void { sight.x = p.x; sight.y = p.y; sight.z = p.z; sight.now += dt; sightUniforms.uNow.value = sight.now; growBlades(dt); }

/**
 * Between so many metres before `lod` and `lod` itself a thing keeps the shape it has: whoever goes away leaves it whole up to `lod`, and whoever
 * comes finds it whole that much nearer. Nobody can stand where a thing is half one shape and half the other. And over how many metres before
 * `hide` the plain shape goes over into nothing, or into its card.
 */
export const giveWay = (lod: number): number => Math.min(16, Math.max(4, lod * 0.25));
export const goAway = (hide: number): number => Math.min(120, Math.max(6, hide * 0.2));
/** And over how many it goes over into its card: few, for each has its own distance for it (cardFrom in continent/planting.ts), and nobody should stand before a wood of dots. */
export const toCard = (far: number): number => Math.min(16, Math.max(5, far * 0.05));
/**
 * How much of a tree is still its model, and the rest is its card: by the distance `d`, by how far it is a model (`far`), and by how many seconds its
 * card has been there (`since`; below nothing: it is not there yet). A model never goes before its card is painted. Together they have to be exactly
 * one tree, so this is written once for this side and once for the shader of the cards (continent/woods.ts), and test/cards.test.ts reads both.
 */
export const modelShare = (d: number, far: number, since: number): number => Math.floor(Math.max(Math.min(1, Math.max(0, (far - d) / toCard(far))), 1 - Math.min(1, Math.max(0, since / COMES_S))) * 127 + 0.5) / 127;
export const MODEL_SHARE = 'floor( max( clamp( ( far - d ) / clamp( far * 0.05, 5.0, 16.0 ), 0.0, 1.0 ), 1.0 - clamp( since / 0.7, 0.0, 1.0 ) ) * 127.0 + 0.5 ) / 127.0';
/**
 * Two shapes of a thing never fit each other exactly: if one had just the pixels the other leaves, one would see the sky through a tree for as
 * long as it changes. So the new one comes up behind the whole old one, and only when it is all there does the old one go: of a change that is
 * `share` done, so much is drawn of the shape it comes from (give it what is left of the change) and of the one it goes to.
 */
export const partOf = (share: number): number => Math.min(1, 2 * share);
/** One shape goes over into the other in so many seconds, wherever one stands meanwhile. */
export const TURN_S = 1.2;
/** What comes too late comes up within so many seconds. */
export const COMES_S = 0.7;
