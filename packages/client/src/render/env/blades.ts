import * as THREE from 'three';

/**
 * How much of the grass is drawn. A machine that cannot keep up gets fewer blades, closer round the player and a little broader,
 * so that no bare ground shows between them. Only counts and two numbers change: no buffer and no shader is made for it, so it can
 * go up and down at any time (adaptive.ts).
 */
export const bladeUniforms = { /** How much broader, and how much of the distance is left. */ uBlades: { value: new THREE.Vector2(1, 1) } };
let share = 1;
export const bladeShare = (): number => share;
export function setBlades(v: number): void { share = v; bladeUniforms.uBlades.value.set(broader(v), 0.72 + 0.28 * v); }
/** Half of what is missing is made up for by breadth: at a third of the blades each is about a third broader. */
export const broader = (v: number): number => 1 + 0.5 * (1 / Math.sqrt(Math.max(v, 0.2)) - 1);
