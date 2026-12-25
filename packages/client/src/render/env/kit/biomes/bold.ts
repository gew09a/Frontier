import type { BiomeId, RegionId } from '@frontier/shared';
import type { CoverPart } from './table.ts';
import type { CoverId } from './types.ts';

/**
 * What covers the ground in the present look (materials/look.ts; the first one keeps the table in table.ts). Every country has one
 * colour that leads, light and dark enough apart to be read from afar, and one that answers it: the petals, in ACCENTS. No soil
 * lies bare where something could grow on it: that is what `lawn` is for, short blades in the ground's own colour under all the rest.
 */
const c = (id: CoverId, n: number, scale: readonly [number, number], tint: readonly [string, string], more: Omit<CoverPart, 'id' | 'n' | 'scale' | 'tint'> = {}): CoverPart => ({ id, n, scale, tint, ...more });
/** `thick` 0..1. */
const lawn = (thick: number, dark: string, light: string, more: Omit<CoverPart, 'id' | 'n' | 'scale' | 'tint'> = {}): CoverPart => c('lawn', Math.round(thick * LAWN_MOST), [0.75, 1.4], [dark, light], { ground: 0.5, ...more });
export const LAWN_MOST = 6800;

export const BOLD_COVER: Readonly<Partial<Record<BiomeId, readonly CoverPart[]>>> = {
  // ── Mild ──
  meadow: [lawn(1, '#4a682e', '#8c9e4a'), c('tallgrass', 1500, [0.7, 1.5], ['#66783a', '#bdb262'], { patch: 0.45, patchM: 12 }), c('flowers', 1800, [0.9, 1.55], ['#4c6a30', '#6d8a40'], { patch: 0.5, patchM: 11 }), c('clover', 600, [0.8, 1.6], ['#3f6330', '#6f8c42'], { patch: 0.6, patchM: 7 })],
  downs: [lawn(1, '#66733a', '#aca75a'), c('tallgrass', 1000, [0.55, 1.15], ['#988e4c', '#d2c27c'], { patch: 0.6, patchM: 14 }), c('flowers', 1150, [0.7, 1.2], ['#6d7a3c', '#8d9550'], { patch: 0.58, patchM: 9 })],
  broadleaf: [lawn(0.7, '#435e2c', '#7e9040', { patch: 0.25, patchM: 9 }), c('fern', 760, [0.7, 1.35], ['#3c5c26', '#879a40'], { patch: 0.5, patchM: 9 }), c('bells', 1500, [0.8, 1.4], ['#3f5c2c', '#5b7a3c'], { bloom: ['#5054b8', '#7a72cc'], patch: 0.5, patchM: 13 }), c('flowers', 780, [0.75, 1.3], ['#48662e', '#66843c'], { patch: 0.64, patchM: 9 }), c('litter', 1500, [0.7, 1.4], ['#6b4526', '#b07c3c'], { patch: 0.1, patchM: 6 }), c('clover', 500, [0.8, 1.5], ['#3c5e2c', '#68883e'], { patch: 0.5, patchM: 8 })],
  oldgrowth: [lawn(0.55, '#2c4a24', '#5f7f36', { patch: 0.35, patchM: 8 }), c('fern', 1500, [0.8, 1.8], ['#29491f', '#6c8c38'], { patch: 0.4, patchM: 9 }), c('moss', 800, [0.9, 2.4], ['#38522a', '#6a803c'], { patch: 0.35, patchM: 7 }), c('clover', 1200, [0.8, 1.5], ['#305427', '#5d8439'], { patch: 0.35, patchM: 10 }), c('litter', 1500, [0.8, 1.5], ['#5e3a20', '#9e6434'], { patch: 0.15 })],
  marsh: [lawn(0.85, '#4b5126', '#8f8b40', { patch: 0.2, patchM: 9 }), c('reeds', 1300, [0.8, 1.5], ['#5a5a2a', '#aa9c4c'], { patch: 0.65, patchM: 10 }), c('tallgrass', 1300, [0.7, 1.5], ['#535927', '#a09846'], { patch: 0.35, patchM: 9 }), c('flowers', 520, [0.9, 1.5], ['#4e5a2c', '#6d7638'], { patch: 0.7, patchM: 8 }), c('clover', 500, [0.8, 1.6], ['#3e5026', '#687a38'], { patch: 0.5 })],
  mangrove: [lawn(0.35, '#444d28', '#7e8242', { patch: 0.5, patchM: 7 }), c('seagrass', 700, [0.6, 1.2], ['#3f5a34', '#7a8c4c'], { patch: 0.8, patchM: 9 }), c('litter', 1200, [0.7, 1.3], ['#5c4426', '#937a3c'], { patch: 0.3 }), c('fern', 300, [0.7, 1.3], ['#3a5228', '#74863c'], { patch: 0.7, patchM: 8 })],
  beach: [lawn(0.3, '#878650', '#beb676', { patch: 0.95, patchM: 11 }), c('tallgrass', 700, [0.6, 1.2], ['#8e8c50', '#cec084'], { patch: 0.9, patchM: 11 }), c('pebbles', 520, [0.5, 1.6], ['#8f867a', '#c8bda8'], { patch: 0.6, patchM: 9 })],
  seacliff: [lawn(0.95, '#52704a', '#93a366'), c('heather', 900, [0.5, 0.95], ['#4f6a44', '#6e8450'], { bloom: ['#cc6f9a', '#df9aba'], patch: 0.6, patchM: 6 }), c('tallgrass', 900, [0.6, 1.2], ['#7c8658', '#beb682'], { patch: 0.55, patchM: 10 }), c('flowers', 260, [0.6, 1], ['#5b7040', '#7a8c4e'], { patch: 0.6, patchM: 6 }), c('pebbles', 300, [0.6, 2], ['#77766e', '#a09c90'])],
  heath: [lawn(0.75, '#65663e', '#a39c5c', { patch: 0.2, patchM: 11 }), c('heather', 3000, [0.7, 1.4], ['#5a5640', '#857c56'], { bloom: ['#8c4c88', '#b078ae'], patch: 0.3, patchM: 13 }), c('tallgrass', 900, [0.6, 1.2], ['#8e7c46', '#caae68'], { patch: 0.6, patchM: 11 }), c('pebbles', 220, [0.6, 2], ['#7d7a70', '#a5a094'])],
  alpine: [lawn(1, '#446b3c', '#8dab58'), c('flowers', 1300, [0.5, 0.95], ['#4e6e38', '#6e8c46'], { patch: 0.45, patchM: 6 }), c('tallgrass', 500, [0.5, 1], ['#728549', '#b6b66e'], { patch: 0.65, patchM: 10 }), c('pebbles', 320, [0.6, 2.2], ['#83827c', '#b0ada2'])],
  // ── Cold ──
  conifer: [lawn(0.45, '#3b5130', '#6d8142', { patch: 0.4, patchM: 9 }), c('litter', 1700, [0.6, 1.2], ['#5c3c24', '#966a3c'], { patch: 0.1 }), c('moss', 1000, [0.9, 2.4], ['#45552b', '#73843e'], { patch: 0.45, patchM: 8 }), c('fern', 620, [0.7, 1.25], ['#36502a', '#738b3e'], { patch: 0.6, patchM: 9 }), c('heather', 700, [0.6, 1.1], ['#3a4a26', '#5a6a34'], { bloom: ['#4a5688'], patch: 0.6, patchM: 9 })],
  taiga: [lawn(0.45, '#6b7560', '#abae90', { patch: 0.5, patchM: 9 }), c('tallgrass', 760, [0.5, 1], ['#8c8a68', '#d1cbb0'], { patch: 0.6, patchM: 9 }), c('heather', 600, [0.5, 1], ['#5c5444', '#8a7e64'], { bloom: ['#dfe6ee', '#c8d4e0'], patch: 0.65, patchM: 9 }), c('litter', 600, [0.6, 1.1], ['#5c4632', '#8c6c4a'], { patch: 0.3 }), c('pebbles', 200, [0.6, 1.8], ['#7c8088', '#b8bec6'])],
  tundra: [lawn(0.65, '#7c5c36', '#ba9654', { patch: 0.25, patchM: 10 }), c('heather', 2600, [0.6, 1.3], ['#74402a', '#b0683a'], { bloom: ['#a83828', '#cc7432'], patch: 0.35, patchM: 10 }), c('moss', 900, [0.8, 2.2], ['#a8a884', '#d8d6b4'], { patch: 0.5, patchM: 6 }), c('flowers', 420, [0.6, 1.2], ['#7a7a44', '#9c9858'], { patch: 0.8, patchM: 9 }), c('pebbles', 300, [0.6, 2.2], ['#74726e', '#a4a098'])],
  glacier: [c('pebbles', 160, [0.6, 2], ['#8fb4cc', '#dbe8f2'], { patch: 0.7 })],
  scree: [lawn(0.3, '#677146', '#9e9c60', { patch: 0.8, patchM: 7 }), c('pebbles', 1500, [0.7, 2.6], ['#6b6a68', '#a4a098'], { ground: 0.3 }), c('moss', 300, [0.7, 1.4], ['#6f7a3c', '#a4a452'], { patch: 0.75 })],
  // ── Dry ──
  steppe: [lawn(0.95, '#8c7a40', '#c6ab66'), c('plumes', 2900, [0.6, 1.1], ['#96803e', '#cbb070'], { bloom: ['#e0cc98', '#d2b67a'], patch: 0.35, patchM: 22 }), c('tallgrass', 1900, [0.6, 1.2], ['#8a7638', '#d0b26c'], { patch: 0.2, patchM: 15 }), c('flowers', 260, [0.8, 1.3], ['#8a7a38', '#a8944a'], { patch: 0.75, patchM: 7 })],
  scrub: [lawn(0.55, '#8c7e46', '#c8b06a', { patch: 0.4, patchM: 10 }), c('tallgrass', 1100, [0.5, 1.1], ['#9a8648', '#d0b974'], { patch: 0.45, patchM: 9 }), c('spires', 420, [0.7, 1.2], ['#6c7648', '#98a06a'], { bloom: ['#8068ac', '#9c88c4'], patch: 0.75, patchM: 7 }), c('pebbles', 520, [0.6, 2], ['#a08c70', '#cbb99a']), c('thornweed', 200, [0.7, 1.4], ['#7a6844', '#a89464'], { patch: 0.5 })],
  savanna: [lawn(0.95, '#92783a', '#ccac62'), c('tallgrass', 2600, [0.7, 1.4], ['#9e8038', '#dcbe74'], { patch: 0.3, patchM: 14 }), c('pebbles', 200, [0.6, 1.8], ['#8a5638', '#b47c52'])],
  dunes: [c('tallgrass', 200, [0.6, 1.3], ['#a28c50', '#d8c080'], { patch: 0.92, patchM: 8 }), c('pebbles', 160, [0.5, 1.4], ['#a87e50', '#d4aa78'], { patch: 0.75 })],
  mesa: [lawn(0.22, '#a68642', '#d8b66c', { patch: 0.82, patchM: 8 }), c('tallgrass', 620, [0.5, 1], ['#a88a4a', '#dabb76'], { patch: 0.6, patchM: 8 }), c('pebbles', 900, [0.6, 2.2], ['#94502e', '#c8804e']), c('flowers', 240, [0.6, 1.1], ['#7e7a44', '#9c9456'], { patch: 0.75, patchM: 6 }), c('thornweed', 260, [0.7, 1.3], ['#8a7048', '#b4965e'], { patch: 0.4 })],
  oasis: [lawn(1, '#3f7434', '#8bb04c'), c('reeds', 500, [0.9, 1.6], ['#5c7a34', '#94a24c'], { patch: 0.8, patchM: 8 }), c('flowers', 460, [0.8, 1.4], ['#4a7a30', '#6e9440'], { patch: 0.6, patchM: 6 }), c('clover', 700, [0.9, 1.6], ['#3f6e2c', '#6e9a3c'], { patch: 0.4 })],
  // ── Wet heat ──
  jungle: [lawn(0.62, '#2a4a36', '#5f8450', { patch: 0.3, patchM: 8 }), c('fern', 1700, [0.8, 1.6], ['#1f4636', '#5a8a52'], { patch: 0.35, patchM: 8 }), c('clover', 1500, [1.2, 2.3], ['#264e3a', '#668e52'], { patch: 0.35, patchM: 7 }), c('flowers', 460, [1, 1.7], ['#2c5236', '#4c7644'], { patch: 0.6, patchM: 6 }), c('litter', 1300, [0.8, 1.6], ['#523a26', '#8c6a3e'], { patch: 0.15 })],
  // ── Where something is wrong ──
  gloam: [lawn(0.7, '#2c3a4c', '#5d748a', { patch: 0.3, patchM: 9 }), c('glowcaps', 420, [0.8, 1.9], ['#2e3550', '#4c587c'], { bloom: ['#58d8e0', '#48b8f0'], patch: 0.72, patchM: 7 }), c('fern', 800, [0.7, 1.4], ['#26364c', '#56708a'], { patch: 0.5, patchM: 9 }), c('tallgrass', 900, [0.6, 1.3], ['#33435a', '#6d86a0'], { patch: 0.4, patchM: 10 }), c('litter', 800, [0.7, 1.4], ['#28243a', '#4a4462'], { patch: 0.3 })],
  blight: [lawn(0.4, '#5a5236', '#968c54', { patch: 0.5, patchM: 8 }), c('tallgrass', 1100, [0.6, 1.3], ['#6a6236', '#a89e5c'], { patch: 0.5, patchM: 9 }), c('thornweed', 600, [0.8, 1.6], ['#4a3a3c', '#7a5a58'], { patch: 0.5, patchM: 7 }), c('glowcaps', 160, [0.7, 1.4], ['#7a7a4c', '#a0a064'], { bloom: ['#b8d048'], patch: 0.85, patchM: 6 }), c('litter', 700, [0.7, 1.3], ['#4a3838', '#7a5c50'], { patch: 0.3 }), c('pebbles', 260, [0.6, 1.8], ['#5e564e', '#8a8074'])],
  ashland: [lawn(0.22, '#4a4442', '#7c7068', { patch: 0.75, patchM: 8 }), c('cinderweed', 620, [0.7, 1.7], ['#ffffff', '#ffffff'], { patch: 0.55, patchM: 9 }), c('spires', 340, [0.9, 1.6], ['#5a5e48', '#7e8060'], { bloom: ['#8a2f2c', '#bc5630'], patch: 0.9, patchM: 8 }), c('pebbles', 640, [0.6, 2], ['#3a363a', '#6e686a'])],
  stormrock: [lawn(0.5, '#4e6260', '#889c8c', { patch: 0.4, patchM: 9 }), c('pebbles', 900, [0.6, 2.4], ['#465060', '#828c9c']), c('moss', 500, [0.7, 1.7], ['#76783a', '#b0aa50'], { patch: 0.65, patchM: 6 }), c('flowers', 200, [0.5, 1], ['#5c6a5c', '#8a9684'], { patch: 0.8, patchM: 7 })],
  badlands: [lawn(0.28, '#857552', '#bba980', { patch: 0.7, patchM: 8 }), c('pebbles', 900, [0.6, 2.2], ['#7e4a34', '#bc8a60']), c('tallgrass', 460, [0.5, 1], ['#8e7e5c', '#c6b48c'], { patch: 0.7, patchM: 7 }), c('thornweed', 380, [0.8, 1.6], ['#5a3e34', '#8a6450'], { patch: 0.5 }), c('flowers', 120, [0.7, 1.2], ['#7a6440', '#9c8454'], { patch: 0.85, patchM: 6 })],
  rift: [lawn(0.42, '#2c5662', '#5eb0a2', { patch: 0.5, patchM: 9 }), c('tallgrass', 1000, [0.6, 1.4], ['#2c5a60', '#5cb0a4'], { patch: 0.6, patchM: 9 }), c('glowcaps', 200, [0.8, 1.5], ['#4a3e66', '#6e5c94'], { bloom: ['#f07ad0', '#7ae0f0'], patch: 0.8, patchM: 6 }), c('flowers', 160, [0.8, 1.3], ['#3c5a68', '#5c8a8c'], { patch: 0.8, patchM: 6 }), c('pebbles', 700, [0.6, 2.2], ['#3e3a4c', '#746c8c'])],
};

/** The colour that answers a country's own, for its flowers wherever they stand in it. The first is the usual one. */
export const ACCENTS: Readonly<Record<RegionId, readonly string[]>> = {
  hollowdown: ['#c83a28', '#ece2c8'], sallowfen: ['#dcb02c', '#dcb02c', '#e8e0c8'], elderwood: ['#e4decc', '#b8587c'], skerrow: ['#dd98b8', '#ece8dc'], dawnreach: ['#3f60b6', '#ece6d2'], highmarch: ['#e2b62c', '#eeeada'],
  amberveldt: ['#b83428'], jadewater: ['#e25a38', '#e8a83c'], sunscar: ['#cc4068', '#e6a034'], frostmere: ['#eeece4', '#b0463a'], gloamwood: ['#6cc4e0'], palewaste: ['#c4dcf0'], cinderlands: ['#c0502c'], stormcrown: ['#c0ba56'], wyrmspine: ['#a4382c'], riven: ['#d868c0', '#70cede'],
};

/** Soil in the same spirit: pale, deep, and the rock under it where that changes too. */
export const BOLD_SOIL: Readonly<Partial<Record<BiomeId, readonly [pale: string, deep: string, rock?: string]>>> = {
  meadow: ['#828e48', '#4d6834', '#78705e'], downs: ['#9a954e', '#66783a', '#c0b9a4'], broadleaf: ['#6b793e', '#43582d'], oldgrowth: ['#556938', '#334925'], marsh: ['#7a763f', '#464d29'], mangrove: ['#65623a', '#3b3f28'], beach: ['#ceb88c', '#aa956c'],
  seacliff: ['#78885a', '#54684a', '#6c737a'], heath: ['#8e815a', '#665c4a'], alpine: ['#84974e', '#547042', '#85837e'], conifer: ['#64613e', '#3d472c'], taiga: ['#a0a6a0', '#616a5c'], tundra: ['#9a8454', '#745f3e'], glacier: ['#dfe9f0', '#9cc0d6', '#7fb0cc'],
  scree: ['#8c8880', '#66635e'], snowpeak: ['#dfe7ee', '#b4c8d8', '#62666e'], steppe: ['#bba568', '#857846'], scrub: ['#ae985e', '#7c7445'], savanna: ['#c0a05c', '#8e8040'], dunes: ['#e2c28a', '#c69c62', '#bd8148'], mesa: ['#bc805c', '#8e5440', '#a4573a'],
  oasis: ['#72923f', '#456f30'], jungle: ['#5a6e40', '#30452f'], gloam: ['#56626e', '#333c4a', '#565f70'], blight: ['#665c64', '#413a47'], ashland: ['#5a5250', '#352f31', '#38323a'], lavafield: ['#3c3436', '#221d22'], stormrock: ['#647080', '#414c5d', '#48525f'],
  badlands: ['#b3a18a', '#7a6454', '#8c4a3c'], rift: ['#7a6a82', '#473b51', '#584868'],
};
