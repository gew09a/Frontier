import * as THREE from 'three';
import type { School } from '@frontier/shared';

/**
 * Every effect colour in the game. A ramp is five flat tones from hottest to darkest; shaders pick
 * one tone per facet (never a gradient), and a particle cools by walking down its ramp. That is
 * what keeps fire, frost and dust in the same cel-shaded family as the characters.
 */
const RAMPS = {
  // Players: warm, clean, generous.
  brass: ['#fffbe6', '#ffe29a', '#f0ab45', '#a86a34', '#553527'],
  steel: ['#ffffff', '#e9e4d6', '#b9b3a6', '#7d777a', '#4c4650'],
  fire: ['#fff6cf', '#ffcb52', '#ff7d26', '#d1391f', '#571a22'],
  frost: ['#f6feff', '#bdeeff', '#74cdf4', '#3f8fd0', '#2a5590'],
  arcane: ['#fdf0ff', '#deb6ff', '#a968ff', '#6a37d8', '#341d78'],
  nature: ['#f6ffc6', '#bdf05c', '#74c43a', '#3d8637', '#22502e'],
  /** Gold cooling to green, never to brown: healing must not be mistaken for sparks. */
  holy: ['#fffce2', '#ffe989', '#f3cc4b', '#93d15c', '#3f9b5c'],
  wind: ['#ffffff', '#f6efdc', '#ddd2ba', '#b8ab92', '#8b7f6f'],
  gold: ['#fffbdc', '#ffe582', '#f5bd3c', '#c58427', '#70481b'],
  leaf: ['#fff2d2', '#d9b878', '#8f6038', '#5c3b26', '#3a241b'],
  // The enemy: ember in the cracks of something violet-black.
  ember: ['#ffe7ad', '#ff9a3c', '#f04a28', '#9a1f2b', '#2a2029'],
  shadow: ['#ffe0dc', '#ff6578', '#d8234f', '#701647', '#291030'],
  obsidian: ['#8f80a8', '#665a7c', '#463c56', '#2f273c', '#1b1625'],
  /** The brute's own rock, as painted on its body. */
  slag: ['#a88b7a', '#7a6058', '#544349', '#3b2f36', '#251d23'],
  // Ground.
  dust: ['#e2d2b0', '#c0a881', '#98805f', '#72604b', '#504238'],
  /** Clouds: close tones, so a stack of puffs merges into one shape. */
  haze: ['#bcae92', '#a89a80', '#93856d', '#7d705c', '#685d4d'],
  soot: ['#a3969a', '#8b7f86', '#746872', '#5e535f', '#4a404c'],
  ash: ['#c6b8b5', '#988a8c', '#6d6168', '#4a404b', '#2c2631'],
  // Briarvale: what comes out of its creatures, and what they throw.
  blood: ['#b8474a', '#8a1f28', '#5e121c', '#3d0c15', '#22080d'],
  venom: ['#f3ffb0', '#c3e04a', '#7fa62c', '#476420', '#233313'],
  silk: ['#ffffff', '#f1ecdd', '#d6cfba', '#a9a28f', '#6f6a5e'],
  brine: ['#f2fffb', '#bfe9e4', '#79bcc0', '#3f7c88', '#204650'],
  mud: ['#a08a66', '#7a6547', '#5a4831', '#403324', '#291f17'],
  wax: ['#fffbe2', '#f3dfae', '#dcbf86', '#b08f58', '#6f5635'],
  bone: ['#f4ead0', '#d8c7a2', '#ab9673', '#756449', '#43392b'],
  /** The barrow dead burn cold: never red, so nobody takes them for the Ashen Horde. */
  grave: ['#f0fff8', '#a4f2dd', '#4fb8a6', '#25685f', '#123532'],
  rage: ['#ffeadb', '#ff8a6a', '#ee3a32', '#a3202c', '#4c1220'],
} as const satisfies Record<string, readonly [string, string, string, string, string]>;

export type RampName = keyof typeof RAMPS;
export const RAMP_STEPS = 5;
const names = Object.keys(RAMPS) as RampName[];
export const RAMP_COUNT = names.length;

export const RAMP_ID = Object.fromEntries(names.map((n, i) => [n, i])) as Record<RampName, number>;

/** Linear colours, `RAMP_STEPS` per ramp, shared by every effect material. */
export const rampUniform = { value: names.flatMap((n) => RAMPS[n].map((c) => new THREE.Color(c))) };

/** What a hit of this school looks like. Shadow is the enemy's magic; physical is brass and sparks. */
export const SCHOOL_RAMP: Readonly<Record<School, RampName>> = {
  physical: 'brass', fire: 'fire', frost: 'frost', arcane: 'arcane', nature: 'nature', holy: 'holy', shadow: 'shadow',
};
