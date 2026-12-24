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

/** What a town is built of, in the painted look: warm cream, honey straw, brick red, blue slate, brown wood. Anything else is only made fuller. */
const PAINTED_AS: Readonly<Record<string, string>> = {
  // The faded paints of the building kit (env/kit/palette.ts).
  '#b2a78e': '#e0d1aa', '#887d66': '#bfa87c', '#876a3a': '#cb9945', '#544029': '#8b6333', '#7b776d': '#a5a39c', '#4b4848': '#5d5e68', '#4d382b': '#835639', '#30241e': '#5d3f2c', '#564231': '#936743', '#382a21': '#6b4931',
  '#6a2f30': '#a33c39', '#401f26': '#702c33', '#2c5452': '#347c79', '#1c3338': '#285259', '#568379': '#74a99a', '#31453a': '#466f51', '#1f2e2a': '#315243', '#78705f': '#a99c83', '#564f46': '#8a7f6e', '#515d36': '#67853f', '#37452d': '#466739', '#775e39': '#b48339',
  // Roofs, walls and quarry stone by their own names.
  '#33474b': '#48707c', '#583a37': '#97503f', '#583f30': '#8e6546', '#593933': '#a05640', '#533235': '#8f4440', '#3c4a48': '#587370', '#383a52': '#4d5288', '#90926f': '#d4c8a2', '#8b8271': '#cbbd9c', '#655745': '#b39a72',
  '#77716a': '#aba190', '#58534c': '#877d6e', '#6e695e': '#a1988a', '#877e6d': '#b0a48c', '#655e51': '#8c8170', '#80786a': '#aa9f8b', '#615a4e': '#877c6b', '#857c6b': '#aea28a', '#645c50': '#8a7e6c', '#6f685a': '#9c917d', '#89816f': '#b8ab91',
  '#a2977f': '#d2c09c', '#8c7c62': '#c9aa7c', '#78633f': '#b6924e', '#5a4932': '#8d6d40', '#5c3733': '#9c4c3a', '#3f454b': '#566677', '#4f4034': '#8a6545', '#5c3b26': '#76512f', '#8f6038': '#a5713f',
  '#857660': '#a08f74', '#4a3d30': '#80623f', '#5a4c3c': '#8f7048', '#8a7354': '#a07c4e', '#7d6748': '#a5824d', '#3f3a36': '#62554a', '#5a4632': '#80603c', '#6f6a68': '#7b7674', '#3d3027': '#5d4430', '#4e4433': '#7d6442',
};

/** The painted look has the same paints, fuller and less dark: what was nearly black there is a colour here. */
function fuller(c: THREE.Color): THREE.Color {
  const q = { h: 0, s: 0, l: 0 };
  c.getHSL(q, THREE.SRGBColorSpace);
  return c.setHSL(q.h, q.s < 0.02 ? q.s : Math.min(Math.max(q.s, 0.74), q.s * (q.h > 0.17 && q.h < 0.45 ? 1.0 : 1.14) + 0.02), q.l < 0.52 ? q.l + (0.52 - q.l) * 0.24 : q.l, THREE.SRGBColorSpace);
}

/** Hex (sRGB) → cached linear colour. Callers must not mutate the result. */
export function tone(hex: string): THREE.Color {
  let c = cache.get(hex);
  if (!c) { const own = PAINTED ? PAINTED_AS[hex] : undefined; c = new THREE.Color(own ?? hex); if (PAINTED && !own) fuller(c); cache.set(hex, c); }
  return c;
}

export function mixTone(a: string, b: string, t: number): string {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

/** School → glow colour, used for hand/weapon glows while casting. */
export const SCHOOL_GLOW = {
  physical: '#ffd9a0', fire: '#ff8a34', frost: '#7fd8ff', arcane: '#b98aff', nature: '#8fe05a', holy: '#ffe48a', shadow: '#e8305a',
} as const;
