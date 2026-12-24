import * as THREE from 'three';
import { PAINTED } from './look.ts';

/**
 * One palette for the whole game. Two families that never mix: the players' warm stone, wood,
 * cream and brass against the AI faction's violet-black obsidian and ember. Nothing here is a
 * pure primary or a neutral grey; every "grey" leans warm (players) or violet (AI).
 */
export const PAL = {
  // Player side
  cream: '#ecdcb6', creamShade: '#c9b283', brass: '#d79f45', brassDark: '#8f5f28',
  steel: '#b3aea2', steelDark: '#6f6a68', steelBlue: '#8b97a1',
  leather: '#81502f', leatherDark: '#4e3224', wood: '#8f6038', woodDark: '#5c3b26',
  crimson: '#a8313a', crimsonDark: '#6d1f2f', teal: '#2f8d8a', tealDark: '#1c545f', tealPale: '#7fc0b2',
  moss: '#3f6e55', mossDark: '#274a42',
  skin: '#d99e74', skinDark: '#a8683f', hair: '#6d3d22',
  stone: '#b5a283', stoneShade: '#857660',

  // AI faction
  obsidian: '#352d43', obsidianLight: '#554a66', obsidianDark: '#1d1827',
  ash: '#97898a', ashDark: '#5f5258', ashSkin: '#8c7a78', ashSkinDark: '#5a4a50',
  bone: '#dcc9a2', boneShade: '#a08a68',
  crimsonDeep: '#8a1a2a', crimsonBlack: '#4a1220',
  ember: '#ff6a24', emberHot: '#ffc25e', emberRed: '#f0322c', coal: '#2a2128', slag: '#4b3d42',
  slagWarm: '#6c5550',

  // World
  grass: '#93a04a', grassLight: '#bdb55c', grassDark: '#66803c', dryGrass: '#b9a05a',
  path: '#c19c6a', pathDark: '#99764e', ashGround: '#85736f', ashGroundDark: '#5d4f55', scorch: '#4a3d45',
  leaf: '#7f9a3e', leafWarm: '#c98f3a', leafDark: '#4f7038',
} as const;

const cache = new Map<string, THREE.Color>();

/** The painted look has the same paints, fuller and less dark: what was nearly black there is a colour here. */
function fuller(c: THREE.Color): THREE.Color {
  const q = { h: 0, s: 0, l: 0 };
  c.getHSL(q, THREE.SRGBColorSpace);
  return c.setHSL(q.h, q.s < 0.02 ? q.s : Math.min(Math.max(q.s, 0.74), q.s * 1.16 + 0.02), q.l < 0.52 ? q.l + (0.52 - q.l) * 0.24 : q.l, THREE.SRGBColorSpace);
}

/** Hex (sRGB) → cached linear colour. Callers must not mutate the result. */
export function tone(hex: string): THREE.Color {
  let c = cache.get(hex);
  if (!c) { c = new THREE.Color(hex); if (PAINTED) fuller(c); cache.set(hex, c); }
  return c;
}

export function mixTone(a: string, b: string, t: number): string {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

/** School → glow colour, used for hand/weapon glows while casting. */
export const SCHOOL_GLOW = {
  physical: '#ffd9a0', fire: '#ff8a34', frost: '#7fd8ff', arcane: '#b98aff', nature: '#8fe05a', holy: '#ffe48a', shadow: '#e8305a',
} as const;
