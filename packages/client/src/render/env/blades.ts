import * as THREE from 'three';
import { BLADE } from '../materials/way.ts';

/**
 * How much of the grass is drawn. A machine that cannot keep up gets fewer blades, closer round the player and a little broader,
 * so that no bare ground shows between them. Only counts and two numbers change: no buffer and no shader is made for it, so it can
 * go up and down at any time (adaptive.ts).
 */
export const bladeUniforms = { /** How much broader, and how much of the distance is left. */ uBlades: { value: new THREE.Vector2(BLADE, 1) } };
let share = 1, goal = -1;
/** So many seconds from none of them to all of them. */
const GROWS_S = 6;
export const bladeShare = (): number => share;
export function setBlades(v: number): void { share = goal = v; bladeUniforms.uBlades.value.set(broader(v) * BLADE, 0.72 + 0.28 * v); }
/** Half of what is missing is made up for by breadth: at a third of the blades each is about a third broader. */
export const broader = (v: number): number => 1 + 0.5 * (1 / Math.sqrt(Math.max(v, 0.2)) - 1);
/** The same, but a meadow somebody is looking at grows denser or thinner over some seconds. The first time it is there at once. */
export function wantBlades(v: number): void { if (goal < 0) setBlades(v); else goal = v; }
export function growBlades(dt: number): void { if (goal < 0 || share === goal) return; const to = goal, k = dt / GROWS_S; setBlades(Math.abs(to - share) <= k ? to : share + Math.sign(to - share) * k); goal = to; }
