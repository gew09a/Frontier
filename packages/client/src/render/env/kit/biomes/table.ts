import { alike } from '@frontier/shared';
import type { BiomeId } from '@frontier/shared';
import type { CoverId, DressKind } from './types.ts';

/**
 * What the client adds to each country beyond the trees and rocks both sides know (BIOME_GROWTH in
 * shared/continent/growth.ts): small things that lie about, and what covers the ground.
 */

/** [what, how many on a cell of 64 m, smallest and largest scale, how much it keeps to patches 0..1]. */
export type DressOdds = readonly [DressKind, number, number, number, number];
/** Least and greatest depth of water a thing lies in; a least of 0 will do with dry ground. Left out of the list: dry ground only. */
export const DRESS_WET: Readonly<Partial<Record<DressKind, readonly [least: number, most: number]>>> = {
  lilypads: [0.25, 2], papyrus: [0, 0.8], knees: [0, 0.7], breathers: [0, 0.35], seaweed: [0, 0.5], wrack: [0, 0.6], kelp: [1.8, 12], shells: [0, 0.4],
};

export interface CoverPart {
  id: CoverId;
  /** Tufts on a tile of 62 m round the player. */
  n: number;
  scale: readonly [number, number];
  /** Dark and light end of its colour, as painted. */
  tint: readonly [string, string];
  /** Colour of petals, tips or caps, for those that have them. */
  bloom?: readonly string[];
  /** 0 takes only its own colour … 1 only the ground's. */
  ground?: number;
  /** 0 everywhere … 1 in patches with bare ground between, and their size in metres. */
  patch?: number; patchM?: number;
}

const c = (id: CoverId, n: number, scale: readonly [number, number], tint: readonly [string, string], more: Omit<CoverPart, 'id' | 'n' | 'scale' | 'tint'> = {}): CoverPart => ({ id, n, scale, tint, ...more });

/** Short blades in the ground's own colour, under all the rest (bold.ts has the same). */
const lawn = (thick: number, dark: string, light: string, more: Omit<CoverPart, 'id' | 'n' | 'scale' | 'tint'> = {}): CoverPart => c('lawn', Math.round(thick * 6800), [0.75, 1.4], [dark, light], { ground: 0.5, ...more });
/** What covers the ground, as it looked at first. How it does now: bold.ts; which of them holds: covers.ts. */
export const PLAIN_COVER: Readonly<Record<BiomeId, readonly CoverPart[]>> = alike({
  meadow: [c('grass', 3600, [0.8, 1.7], ['#4f6a2c', '#86a04a'], { ground: 0.4 }), c('tallgrass', 1500, [0.7, 1.6], ['#5e7434', '#a3ab5a'], { patch: 0.45, patchM: 12 }), c('flowers', 900, [0.8, 1.5], ['#4c6a30', '#6d8a40'], { bloom: ['#d8412f', '#f0e9d2', '#5b78c8', '#e8bd3c'], patch: 0.7, patchM: 11 })],
  downs: [c('turfgrass', 4200, [0.7, 1.3], ['#6d7a3c', '#a9ac62'], { ground: 0.5 }), c('tallgrass', 700, [0.5, 1.1], ['#8d8a4c', '#c2b876'], { patch: 0.7, patchM: 14 }), c('flowers', 520, [0.55, 1], ['#6d7a3c', '#8d9550'], { bloom: ['#f2ead0', '#e6c84a', '#a37bb8'], patch: 0.6, patchM: 7 })],
  broadleaf: [c('bells', 2200, [0.8, 1.5], ['#3f5c2c', '#5b7a3c'], { bloom: ['#5a5fc4', '#7a72d6'], patch: 0.55, patchM: 13 }), c('fern', 420, [0.7, 1.4], ['#3d5a24', '#7c9440'], { patch: 0.6, patchM: 8 }), c('grass', 900, [0.6, 1.2], ['#4c6428', '#7f9442'], { patch: 0.5, patchM: 11 }), c('litter', 700, [0.7, 1.4], ['#6b4a28', '#a07a42'], { patch: 0.2, patchM: 6 })],
  oldgrowth: [c('fern', 1200, [1, 2.1], ['#28431f', '#567a36'], { patch: 0.45, patchM: 9 }), c('moss', 900, [0.9, 2.6], ['#3a5224', '#62783a'], { patch: 0.35, patchM: 7 }), c('clover', 1400, [0.8, 1.5], ['#355426', '#5f8238'], { patch: 0.4, patchM: 10 }), c('litter', 500, [0.8, 1.5], ['#5a3a24', '#8a5a34'], { patch: 0.2 })],
  marsh: [c('reeds', 1300, [0.8, 1.5], ['#5a5f2c', '#97904a'], { patch: 0.7, patchM: 10 }), c('tallgrass', 1200, [0.7, 1.5], ['#4e5428', '#868444'], { patch: 0.4, patchM: 9 }), c('flowers', 160, [0.9, 1.5], ['#4e5a2c', '#6d7638'], { bloom: ['#e2bf3a', '#f0ead8'], patch: 0.8, patchM: 8 }), c('clover', 500, [0.8, 1.6], ['#3e5026', '#687a38'], { patch: 0.5 })],
  mangrove: [c('seagrass', 700, [0.6, 1.2], ['#3f5a34', '#7a8c4c'], { patch: 0.8, patchM: 9 }), c('litter', 500, [0.7, 1.3], ['#5c4426', '#8a7438'], { patch: 0.4 })],
  beach: [c('tallgrass', 420, [0.6, 1.2], ['#8a8a52', '#c4b87c'], { patch: 0.95, patchM: 11 }), c('pebbles', 420, [0.5, 1.7], ['#8f867a', '#c8bda8'], { patch: 0.6, patchM: 9 })],
  seacliff: [c('turfgrass', 3400, [0.7, 1.3], ['#5b7040', '#93a05e'], { ground: 0.4 }), c('heather', 900, [0.5, 0.95], ['#4f6a44', '#6e8450'], { bloom: ['#d47aa8', '#e8a0c4'], patch: 0.62, patchM: 6 }), c('flowers', 240, [0.5, 0.9], ['#5b7040', '#7a8c4e'], { bloom: ['#f4eee4'], patch: 0.6, patchM: 6 }), c('tallgrass', 700, [0.6, 1.2], ['#84885a', '#b8ae7a'], { patch: 0.6, patchM: 10 }), c('pebbles', 260, [0.6, 2], ['#77766e', '#a09c90'])],
  heath: [c('heather', 3200, [0.7, 1.5], ['#4a3a34', '#6a5a44'], { bloom: ['#8a4a86', '#a868a4', '#6e3c74'], patch: 0.45, patchM: 13 }), c('tallgrass', 700, [0.6, 1.2], ['#8a7a48', '#c0a868'], { patch: 0.7, patchM: 11 }), c('pebbles', 200, [0.6, 2], ['#7d7a70', '#a5a094'])],
  alpine: [c('turfgrass', 3600, [0.7, 1.3], ['#4e6e38', '#8ea456'], { ground: 0.4 }), c('flowers', 1300, [0.45, 0.95], ['#4e6e38', '#6e8c46'], { bloom: ['#3a55c0', '#f2d23e', '#f4efe2', '#d85a8c'], patch: 0.4, patchM: 6 }), c('pebbles', 300, [0.6, 2.2], ['#83827c', '#b0ada2'])],
  conifer: [c('moss', 1000, [0.9, 2.6], ['#45552b', '#6b7a3a'], { patch: 0.45, patchM: 8 }), c('heather', 900, [0.6, 1.1], ['#3a4a26', '#5a6a34'], { bloom: ['#4a5688', '#7a3c4a'], patch: 0.6, patchM: 9 }), c('fern', 300, [0.7, 1.2], ['#3a5228', '#6a8238'], { patch: 0.7 }), c('litter', 900, [0.6, 1.2], ['#5a3e26', '#7e5834'])],
  taiga: [c('tallgrass', 420, [0.4, 0.8], ['#8c8a6c', '#c8c4ac'], { patch: 0.7, patchM: 9 }), c('heather', 500, [0.5, 1], ['#5c5444', '#8a7e64'], { bloom: ['#dfe6ee', '#c8d4e0'], patch: 0.7, patchM: 9 }), c('pebbles', 160, [0.6, 1.8], ['#7c8088', '#b8bec6'])],
  tundra: [c('heather', 2600, [0.6, 1.3], ['#6a3224', '#a85a30'], { bloom: ['#b03a28', '#d07a34', '#8a2c34'], patch: 0.35, patchM: 10 }), c('moss', 1100, [0.8, 2.2], ['#a8a884', '#d8d6b4'], { patch: 0.5, patchM: 6 }), c('flowers', 500, [0.6, 1.2], ['#7a7a44', '#9c9858'], { bloom: ['#f6f4ec'], patch: 0.85, patchM: 9 }), c('pebbles', 300, [0.6, 2.4], ['#74726e', '#a4a098'])],
  glacier: [c('pebbles', 120, [0.6, 2], ['#9fb4c6', '#dbe8f2'], { patch: 0.7 })],
  scree: [c('pebbles', 1500, [0.7, 3], ['#6b6a68', '#9d9a94'], { ground: 0.3 }), c('turfgrass', 500, [0.6, 1], ['#6c7446', '#98985e'], { patch: 0.9, patchM: 6 }), c('moss', 200, [0.7, 1.4], ['#6f7a3c', '#a4a452'], { patch: 0.8 })],
  snowpeak: [c('pebbles', 260, [0.7, 2.4], ['#5c6068', '#8d929a'], { patch: 0.7 })],
  steppe: [c('plumes', 2900, [0.7, 1.4], ['#a07c34', '#c8a452'], { bloom: ['#d8b468', '#c89c50'], patch: 0.25, patchM: 22 }), c('tallgrass', 1900, [0.7, 1.4], ['#94742e', '#d0a450'], { patch: 0.2, patchM: 15 }), c('flowers', 140, [0.7, 1.2], ['#8a7a38', '#a8944a'], { bloom: ['#c8392c', '#7a56a4'], patch: 0.8, patchM: 7 })],
  scrub: [c('tallgrass', 1000, [0.5, 1.1], ['#9a8648', '#cbb572'], { patch: 0.5, patchM: 9 }), c('spires', 420, [0.7, 1.2], ['#6c7648', '#98a06a'], { bloom: ['#8468b0', '#a08ac8'], patch: 0.8, patchM: 7 }), c('pebbles', 600, [0.6, 2.2], ['#a08c70', '#cbb99a']), c('thornweed', 240, [0.7, 1.4], ['#7a6844', '#a89464'], { patch: 0.5 })],
  savanna: [c('tallgrass', 2600, [0.9, 1.9], ['#a8803a', '#e0b862'], { patch: 0.35, patchM: 14 }), c('grass', 1400, [0.8, 1.5], ['#9a7a36', '#c8a452'], { ground: 0.3 }), c('pebbles', 200, [0.6, 1.8], ['#8a5638', '#b47c52'])],
  dunes: [c('tallgrass', 90, [0.6, 1.3], ['#a08a50', '#d0b878'], { patch: 0.95, patchM: 8 }), c('pebbles', 120, [0.5, 1.4], ['#a87e50', '#d4aa78'], { patch: 0.8 })],
  mesa: [c('tallgrass', 420, [0.5, 1], ['#a88a4a', '#d4b672'], { patch: 0.6, patchM: 8 }), c('pebbles', 900, [0.6, 2.4], ['#94502e', '#c47a4a']), c('flowers', 160, [0.6, 1.1], ['#7e7a44', '#9c9456'], { bloom: ['#f0a832', '#d8486a'], patch: 0.8, patchM: 6 }), c('thornweed', 300, [0.7, 1.3], ['#8a7048', '#b4965e'], { patch: 0.4 })],
  saltflat: [c('pebbles', 260, [0.5, 1.6], ['#c8bcae', '#f2ece2'], { patch: 0.6 }), c('thornweed', 60, [0.6, 1.1], ['#8c4a3c', '#b4705a'], { patch: 0.9, patchM: 8 })],
  oasis: [c('grass', 3200, [0.8, 1.7], ['#4a7a30', '#86ac48'], { ground: 0.25 }), c('reeds', 500, [0.9, 1.6], ['#5c7a34', '#94a24c'], { patch: 0.8, patchM: 8 }), c('flowers', 460, [0.8, 1.4], ['#4a7a30', '#6e9440'], { bloom: ['#e84a6a', '#f4a83a', '#f6eee0'], patch: 0.6, patchM: 6 }), c('clover', 700, [0.9, 1.6], ['#3f6e2c', '#6e9a3c'], { patch: 0.4 })],
  jungle: [c('fern', 1500, [0.9, 1.9], ['#1f4a22', '#4e8a34'], { patch: 0.35, patchM: 8 }), c('clover', 1500, [1.2, 2.4], ['#235228', '#58913a'], { patch: 0.35, patchM: 7 }), c('flowers', 260, [0.9, 1.6], ['#2c5a28', '#4c8236'], { bloom: ['#f0532e', '#e23a78', '#f6c23a'], patch: 0.75, patchM: 6 }), c('litter', 600, [0.8, 1.6], ['#5a3c22', '#86602e'])],
  gloam: [c('glowcaps', 380, [0.8, 1.9], ['#2e3550', '#4c587c'], { bloom: ['#58d8e0', '#8a6af0', '#48b8f0'], patch: 0.75, patchM: 7 }), c('fern', 700, [0.7, 1.5], ['#1c2436', '#34405c'], { patch: 0.5, patchM: 9 }), c('tallgrass', 900, [0.6, 1.3], ['#20283c', '#404a66'], { patch: 0.4, patchM: 10 }), c('litter', 500, [0.7, 1.4], ['#1e1c2a', '#38344a'])],
  blight: [c('tallgrass', 1100, [0.6, 1.3], ['#6a6236', '#a39a58'], { patch: 0.5, patchM: 9 }), c('thornweed', 700, [0.8, 1.6], ['#4a3a3c', '#7a5a58'], { patch: 0.5, patchM: 7 }), c('glowcaps', 160, [0.7, 1.4], ['#7a7a4c', '#a0a064'], { bloom: ['#b8d048', '#d8a030'], patch: 0.85, patchM: 6 }), c('pebbles', 300, [0.6, 1.8], ['#5e564e', '#8a8074'])],
  ashland: [c('cinderweed', 520, [0.7, 1.7], ['#ffffff', '#ffffff'], { patch: 0.6, patchM: 9 }), c('spires', 340, [0.9, 1.7], ['#5a5e48', '#7e8060'], { bloom: ['#8a2f2c', '#bc5630'], patch: 0.93, patchM: 8 }), c('pebbles', 600, [0.6, 2], ['#3e3a3e', '#6e686a'])],
  lavafield: [c('pebbles', 700, [0.7, 2.6], ['#2a2628', '#4e484a']), c('cinderweed', 160, [0.7, 1.3], ['#ffffff', '#ffffff'], { patch: 0.9, patchM: 7 })],
  stormrock: [c('turfgrass', 1300, [0.7, 1.3], ['#5c6a5c', '#8a9684'], { patch: 0.6, patchM: 9 }), c('pebbles', 900, [0.6, 2.6], ['#4a525e', '#7c8694']), c('moss', 300, [0.7, 1.6], ['#5c6a48', '#8c985c'], { patch: 0.7 })],
  badlands: [c('pebbles', 900, [0.6, 2.4], ['#7e4a34', '#b48058']), c('tallgrass', 240, [0.5, 1], ['#9a8058', '#c4a878'], { patch: 0.8, patchM: 7 }), c('thornweed', 420, [0.8, 1.6], ['#5a3e34', '#8a6450'], { patch: 0.5 })],
  rift: [c('tallgrass', 900, [0.6, 1.4], ['#2c5a60', '#5cb0a4'], { patch: 0.65, patchM: 9 }), c('glowcaps', 160, [0.8, 1.5], ['#4a3e66', '#6e5c94'], { bloom: ['#f07ad0', '#7ae0f0'], patch: 0.8, patchM: 6 }), c('pebbles', 800, [0.6, 2.4], ['#3e3a4c', '#6e6884'])],
}, {
  copperwood: [lawn(0.35, '#5c4a28', '#8e753c', { patch: 0.4, patchM: 9 }), c('litter', 2500, [0.7, 1.35], ['#6a2f1b', '#ad652d'], { patch: 0.1 }), c('fern', 520, [0.7, 1.3], ['#64391c', '#a87238'], { patch: 0.55, patchM: 9 }), c('moss', 300, [0.9, 2], ['#474726', '#716f38'], { patch: 0.6, patchM: 7 })],
  valemead: [lawn(0.8, '#5c5530', '#938650', { patch: 0.15, patchM: 14 }), c('tallgrass', 1500, [0.6, 1.4], ['#75663a', '#b89c60'], { patch: 0.45, patchM: 13 }), c('fern', 640, [0.7, 1.3], ['#6a3c1e', '#a86c36'], { patch: 0.6, patchM: 12 }), c('litter', 900, [0.7, 1.3], ['#7a3a1f', '#ad6a32'], { patch: 0.45, patchM: 10 }), c('pebbles', 140, [0.6, 1.8], ['#6c6a68', '#98948c'], { patch: 0.5 }), c('flowers', 220, [0.7, 1.2], ['#6c6a34', '#8c8444'], { bloom: ['#8a4a6a', '#e0d8c0'], patch: 0.7, patchM: 8 })],
  larchwood: [lawn(0.45, '#545130', '#85804a', { patch: 0.4, patchM: 9 }), c('litter', 1700, [0.6, 1.2], ['#664622', '#a27c3c'], { patch: 0.1 }), c('moss', 700, [0.9, 2.2], ['#464f2a', '#70783c'], { patch: 0.5, patchM: 8 }), c('fern', 420, [0.7, 1.2], ['#5a4822', '#96793a'], { patch: 0.6, patchM: 9 })],
  moorheath: [lawn(0.45, '#6b5250', '#a08478', { patch: 0.35, patchM: 11 }), c('heather', 5200, [0.8, 1.5], ['#5a3a46', '#7c4c5c'], { bloom: ['#8b5083', '#a3719a', '#98532f'], patch: 0.12, patchM: 19 }), c('plumes', 420, [0.3, 0.55], ['#a5a294', '#dcd9cc'], { bloom: ['#e8e6da', '#d0cec0'], patch: 0.55, patchM: 12 }), c('pebbles', 220, [0.6, 2], ['#74737a', '#9c9a98'])],
  silvergrass: [lawn(1, '#8a876c', '#c2bea2', { ground: 0.25 }), c('plumes', 3200, [0.32, 0.62], ['#99967c', '#cfccb4'], { bloom: ['#e2e0d0', '#cac8b6'], patch: 0.25, patchM: 22 }), c('tallgrass', 2300, [0.4, 0.8], ['#96937a', '#dad6be'], { patch: 0.2, patchM: 15 }), c('heather', 700, [0.6, 1.1], ['#4c3b38', '#705648'], { bloom: ['#8b5083', '#98532f'], patch: 0.7, patchM: 12 })],
  sheepdown: [lawn(0.95, '#626a4e', '#979b78', { ground: 0.4 }), c('tallgrass', 1300, [0.5, 1.1], ['#85825e', '#bcb792'], { patch: 0.45, patchM: 14 }), c('fern', 260, [0.6, 1], ['#5f4a2c', '#8f7444'], { patch: 0.75, patchM: 10 }), c('clover', 500, [0.7, 1.3], ['#4e6238', '#74864c'], { patch: 0.6, patchM: 7 }), c('pebbles', 120, [0.6, 1.6], ['#73757a', '#9ea09e'])],
  wetsand: [c('pebbles', 300, [0.5, 1.5], ['#6f675c', '#a0968a'], { patch: 0.7, patchM: 9 })],
  // Cropped short by the wind, as green as anything by the sea, and poppies in it.
  chalkdown: [c('lawn', 6400, [0.42, 0.85], ['#4f6a36', '#8a9c5c'], { ground: 0.5 }), c('tallgrass', 160, [0.4, 0.8], ['#8f9c4a', '#c6cc78'], { patch: 0.8, patchM: 13 }), c('flowers', 900, [0.6, 1.1], ['#5f8236', '#86a648'], { bloom: ['#c8362a', '#f2ecdc'], patch: 0.55, patchM: 9 }), c('pebbles', 120, [0.5, 1.6], ['#d8d0bc', '#f0eadb'], { patch: 0.5 })],
  chalkcliff: [c('lawn', 5600, [0.42, 0.85], ['#526d38', '#8e9f60'], { ground: 0.5, patch: 0.1, patchM: 9 }), c('heather', 380, [0.5, 0.9], ['#647c44', '#8a9a58'], { bloom: ['#d98ab0', '#f4ecdc'], patch: 0.65, patchM: 6 }), c('tallgrass', 140, [0.4, 0.8], ['#8f9c4a', '#c6cc78'], { patch: 0.8, patchM: 10 }), c('pebbles', 600, [0.6, 2], ['#d8d0bc', '#f2ecdd'])],
});

export const BIOME_DRESS: Readonly<Record<BiomeId, readonly DressOdds[]>> = alike({
  meadow: [['hazel', 7, 0.7, 1.3, 0.7], ['stones', 4, 0.6, 1.3, 0.3], ['twigs', 2, 0.7, 1.1, 0]],
  downs: [['gorse', 7, 0.6, 1.2, 0.9], ['hazel', 5, 0.6, 1.1, 0.7], ['stones', 9, 0.6, 1.4, 0.5], ['skull', 0.4, 0.8, 1, 0]],
  broadleaf: [['hazel', 20, 0.7, 1.4, 0.6], ['fernclump', 12, 0.7, 1.2, 0.6], ['mushrooms', 9, 0.8, 1.7, 0.6], ['mossstones', 8, 0.7, 1.4, 0.3], ['twigs', 8, 0.7, 1.3, 0]],
  oldgrowth: [['fernclump', 46, 0.8, 1.7, 0.4], ['hazel', 6, 0.9, 1.4, 0.6], ['mossstones', 14, 0.8, 1.8, 0.3], ['mushrooms', 16, 1, 2.2, 0.6], ['twigs', 14, 0.9, 1.7, 0]],
  marsh: [['lilypads', 24, 0.7, 1.6, 0.7], ['knees', 20, 0.6, 1.5, 0.6], ['papyrus', 6, 0.7, 1.1, 0.7], ['hazel', 5, 0.6, 1.1, 0.7], ['mushrooms', 6, 0.8, 1.5, 0.6], ['driftwood', 6, 0.6, 1.2, 0.3]],
  mangrove: [['breathers', 60, 0.7, 1.5, 0.5], ['shells', 14, 0.7, 1.3, 0.6], ['driftwood', 7, 0.7, 1.2, 0.3], ['seaweed', 16, 0.7, 1.4, 0.5], ['bigleaf', 4, 0.5, 0.9, 0.8]],
  beach: [['shells', 22, 0.7, 1.4, 0.6], ['driftwood', 7, 0.6, 1.4, 0.4], ['seaweed', 22, 0.6, 1.5, 0.6], ['stones', 9, 0.6, 1.5, 0.7], ['kelp', 36, 0.7, 1.5, 0.7], ['bones', 0.6, 0.8, 1.2, 0]],
  seacliff: [['stones', 18, 0.7, 1.8, 0.4], ['gorse', 5, 0.5, 1, 0.8], ['shells', 4, 0.7, 1.1, 0.7], ['kelp', 26, 0.8, 1.6, 0.6], ['seaweed', 10, 0.7, 1.4, 0.5]],
  heath: [['gorse', 14, 0.6, 1.3, 0.8], ['heatherbush', 30, 0.7, 1.4, 0.5], ['stones', 12, 0.7, 1.7, 0.4], ['skull', 0.4, 0.8, 1, 0]],
  alpine: [['dwarfpine', 12, 0.6, 1.3, 0.8], ['stones', 16, 0.7, 1.9, 0.4], ['berrybush', 7, 0.6, 1.1, 0.7]],
  conifer: [['mossstones', 18, 0.8, 1.9, 0.3], ['berrybush', 16, 0.6, 1.1, 0.5], ['fernclump', 9, 0.7, 1.2, 0.6], ['twigs', 14, 0.8, 1.6, 0], ['mushrooms', 10, 0.8, 1.7, 0.5]],
  taiga: [['snowbush', 20, 0.6, 1.3, 0.5], ['icechips', 6, 0.5, 1, 0.6], ['stones', 7, 0.6, 1.3, 0.3], ['twigs', 5, 0.8, 1.3, 0], ['skull', 0.6, 0.8, 1.1, 0]],
  tundra: [['berrybush', 26, 0.5, 1, 0.5], ['stones', 18, 0.6, 1.7, 0.5], ['skull', 1.2, 0.9, 1.2, 0], ['bones', 1, 0.8, 1.3, 0]],
  glacier: [['icechips', 30, 0.6, 1.8, 0.5], ['skull', 0.5, 0.8, 1.2, 0]],
  scree: [['stones', 60, 0.7, 2.2, 0.3], ['dwarfpine', 4, 0.4, 0.8, 0.8], ['bones', 0.5, 0.8, 1.1, 0]],
  snowpeak: [['icechips', 14, 0.6, 1.6, 0.5], ['stones', 14, 0.7, 1.8, 0.4]],
  steppe: [['drybush', 5, 0.5, 1, 0.7], ['stones', 5, 0.6, 1.5, 0.5], ['skull', 1.4, 0.9, 1.3, 0], ['tumbleweed', 1.4, 0.8, 1.2, 0]],
  scrub: [['sage', 42, 0.6, 1.4, 0.4], ['drybush', 14, 0.6, 1.2, 0.5], ['agave', 5, 0.6, 1.1, 0.5], ['stones', 16, 0.6, 1.7, 0.4]],
  savanna: [['drybush', 9, 0.6, 1.3, 0.6], ['redstones', 6, 0.6, 1.4, 0.5], ['skull', 1.6, 0.9, 1.3, 0], ['bones', 1, 0.8, 1.2, 0]],
  dunes: [['tumbleweed', 2, 0.7, 1.2, 0], ['bones', 1.4, 0.8, 1.6, 0], ['skull', 1.2, 0.9, 1.4, 0], ['redstones', 3, 0.5, 1.2, 0.6]],
  mesa: [['agave', 9, 0.6, 1.3, 0.5], ['pricklypear', 12, 0.6, 1.4, 0.6], ['sage', 14, 0.5, 1.1, 0.5], ['redstones', 34, 0.6, 2, 0.4], ['skull', 1.2, 0.9, 1.3, 0], ['tumbleweed', 1.6, 0.7, 1.1, 0]],
  saltflat: [['saltplates', 46, 0.7, 1.9, 0.5], ['bones', 1.2, 0.8, 1.4, 0], ['skull', 1.2, 0.9, 1.3, 0]],
  oasis: [['bigleaf', 16, 0.6, 1.2, 0.5], ['laurel', 14, 0.6, 1.2, 0.5], ['papyrus', 26, 0.8, 1.4, 0.6], ['lilypads', 14, 0.6, 1.2, 0.6], ['redstones', 6, 0.6, 1.3, 0.4]],
  jungle: [['bigleaf', 54, 0.7, 1.6, 0.35], ['laurel', 16, 0.7, 1.4, 0.5], ['fernclump', 20, 0.8, 1.6, 0.5], ['mossstones', 9, 0.8, 1.7, 0.3], ['mushrooms', 8, 1, 2, 0.6], ['twigs', 8, 0.8, 1.5, 0]],
  gloam: [['gloomshrooms', 30, 0.7, 1.9, 0.6], ['thornbush', 16, 0.7, 1.5, 0.6], ['twigs', 10, 0.8, 1.5, 0], ['stones', 6, 0.7, 1.4, 0.3], ['bones', 1, 0.8, 1.2, 0]],
  blight: [['pustules', 24, 0.7, 1.8, 0.6], ['blightbush', 16, 0.7, 1.4, 0.5], ['thornbush', 6, 0.6, 1.2, 0.6], ['bones', 2.4, 0.8, 1.3, 0.3], ['twigs', 7, 0.8, 1.4, 0]],
  ashland: [['cinderbush', 14, 0.6, 1.2, 0.5], ['blackstones', 18, 0.6, 1.7, 0.4], ['twigs', 10, 0.8, 1.5, 0], ['firecrack', 4, 0.6, 1.2, 0.7], ['bones', 1.4, 0.8, 1.3, 0]],
  lavafield: [['emberstones', 34, 0.6, 1.8, 0.5], ['blackstones', 24, 0.7, 2, 0.3], ['firecrack', 18, 0.8, 1.9, 0.5]],
  stormrock: [['stones', 26, 0.7, 2, 0.4], ['crystalbuds', 5, 0.6, 1.2, 0.7], ['dwarfpine', 5, 0.5, 0.9, 0.7]],
  badlands: [['redstones', 34, 0.6, 2, 0.4], ['bones', 7, 0.8, 1.8, 0.4], ['skull', 1.6, 0.9, 1.6, 0], ['thornbush', 7, 0.5, 1.1, 0.6], ['tumbleweed', 1.4, 0.7, 1.2, 0]],
  rift: [['crystalbuds', 30, 0.6, 1.8, 0.6], ['blackstones', 18, 0.7, 1.9, 0.4], ['firecrack', 5, 0.7, 1.4, 0.8], ['icechips', 7, 0.6, 1.3, 0.8]],
}, {
  valemead: [['hazel', 1, 0.7, 1.2, 0.7], ['fernclump', 6, 0.7, 1.1, 0.7], ['stones', 9, 0.6, 1.6, 0.4], ['twigs', 5, 0.7, 1.2, 0]],
  copperwood: [['hazel', 1.5, 0.7, 1.2, 0.7], ['fernclump', 6, 0.7, 1.1, 0.6], ['mushrooms', 9, 0.8, 1.7, 0.6], ['mossstones', 12, 0.7, 1.7, 0.3], ['twigs', 14, 0.7, 1.4, 0]],
  moorheath: [['heatherbush', 84, 0.8, 1.7, 0.35], ['stones', 14, 0.7, 1.8, 0.4], ['skull', 0.5, 0.8, 1, 0]], silvergrass: [['stones', 7, 0.6, 1.6, 0.4], ['heatherbush', 8, 0.6, 1.1, 0.7], ['skull', 0.6, 0.8, 1.1, 0]],
  sheepdown: [['stones', 8, 0.6, 1.4, 0.5], ['gorse', 3, 0.5, 0.9, 0.9]], wetsand: [['shells', 14, 0.7, 1.3, 0.6], ['driftwood', 6, 0.6, 1.4, 0.4], ['wrack', 7, 0.7, 1.5, 0.6], ['stones', 6, 0.6, 1.3, 0.7]],
  chalkdown: [['stones', 9, 0.6, 1.4, 0.5], ['gorse', 3, 0.5, 0.9, 0.9]],
});
