import { AT_HOME, NEAR_ZONES } from '../which.ts';
import type { HomeScatterKind, ScatterKind } from '../frontier/layout.ts';
import type { BiomeId, RegionId } from './api.ts';
import { alike } from './nearBiomes.ts';

/**
 * What grows and lies about on the continent: how thick it is where one bumps into it, how tall, how
 * much room it wants, and where it is at home. Shared, because the server walks round the same trees
 * the client draws. The models are in client/src/render/env/kit/biomes, built to exactly these sizes.
 */
export type GrowthKind =
  // Trees and large plants of the mild country
  | 'redwood' | 'mossoak' | 'chestnut' | 'fieldelm' | 'poplar' | 'hawthorn' | 'appletree' | 'rowan' | 'redoak' | 'goldbeech' | 'goldbirch' | 'windthorn' | 'silverbirch' | 'violetthorn' | 'mangrove' | 'bogcypress' | 'seapine'
  // of the cold
  | 'spruce' | 'larch' | 'snowfir' | 'tundrabirch' | 'stormpine'
  // of the dry
  | 'olive' | 'juniper' | 'umbrella' | 'bottletree' | 'drythorn' | 'saguaro' | 'cactus' | 'datepalm'
  // of the wet heat
  | 'shorepalm' | 'junglegiant' | 'treefern' | 'bamboo' | 'figruin'
  // Where something is wrong
  | 'gloamtree' | 'blighttree' | 'burnttree' | 'petrified' | 'giantcap' | 'glowcap'
  // Wood that lies or stands about dead
  | 'stump' | 'log'
  // Rock
  | 'crag' | 'tor' | 'menhir' | 'snowrock' | 'seastack' | 'basalt' | 'karst' | 'mesarock' | 'hoodoo' | 'termite'
  // Ice, salt, fire, glass
  | 'iceblock' | 'serac' | 'saltpillar' | 'lavarock' | 'lavaspire' | 'crystal' | 'riftrock' | 'fulgurite'
  // Under water
  | 'coral'
  // Of dragons, and of what they ate
  | 'dragonrib' | 'dragonskull' | 'vertebra' | 'tusk';

export interface GrowthDef {
  /** Collider at scale 1: radius between knee and head, and height. */
  r: number; h: number;
  /** Metres it keeps between itself and its own kind. Two different ones share the difference. */
  gap: number;
  /** Steepest ground it stands on, rise over run. */
  slope: number;
  /** Least and greatest depth of water it stands in, in metres. A least of 0 or below: dry ground will do as well. Left out: dry ground only. */
  wet?: readonly [number, number];
  /** Shaped by the wind: all of them lean the same way, towards +x at yaw 0. */
  wind?: true;
}

const g = (r: number, h: number, gap: number, slope: number, more: Partial<GrowthDef> = {}): GrowthDef => ({ r, h, gap, slope, ...more });

export const GROWTH: Readonly<Record<GrowthKind, GrowthDef>> = {
  redwood: g(2.2, 56, 9, 0.8), mossoak: g(1.15, 24, 9, 0.8), chestnut: g(1, 24, 6.6, 0.8), fieldelm: g(0.7, 16, 8, 0.7), poplar: g(0.5, 24, 5, 0.6), hawthorn: g(0.45, 6.5, 6, 0.8, { wind: true }), appletree: g(0.4, 6.4, 6, 0.4), rowan: g(0.32, 8.5, 6, 0.9), redoak: g(1.1, 24, 8.4, 0.8), goldbeech: g(0.95, 24, 6.8, 0.8), goldbirch: g(0.42, 19, 5.6, 0.9), silverbirch: g(0.42, 19, 5.6, 0.9), violetthorn: g(0.45, 6.5, 6, 0.8), windthorn: g(0.45, 6.5, 6, 0.8, { wind: true }),
  mangrove: g(1.5, 11, 6.5, 0.5, { wet: [0, 1.1] }), bogcypress: g(1.4, 27, 7, 0.4, { wet: [0, 1.3] }), seapine: g(0.6, 12, 7, 0.9, { wind: true }),
  spruce: g(0.6, 30, 5.6, 1), larch: g(0.6, 25, 6.4, 1), snowfir: g(0.7, 27, 6.4, 0.9), tundrabirch: g(0.35, 5, 5, 0.7), stormpine: g(0.7, 19, 8, 1, { wind: true }),
  olive: g(0.8, 8, 7, 0.7), juniper: g(0.6, 7, 6.5, 1), umbrella: g(0.55, 11, 11, 0.5), bottletree: g(1.9, 16, 13, 0.4), drythorn: g(0.4, 5.5, 5.5, 0.8), saguaro: g(0.45, 7, 5.5, 0.7), cactus: g(1, 3.6, 4.5, 0.7), datepalm: g(0.4, 13, 4.6, 0.5),
  shorepalm: g(0.4, 12, 5, 0.6), junglegiant: g(2.3, 46, 10, 0.7), treefern: g(0.36, 6.5, 4.4, 0.9), bamboo: g(1.2, 13, 4.6, 0.8), figruin: g(2.7, 19, 11, 0.5),
  gloamtree: g(1.25, 27, 8, 0.8), blighttree: g(0.9, 14, 8, 0.7), burnttree: g(0.6, 15, 6, 0.8), petrified: g(1.4, 7, 7, 0.7), giantcap: g(1.2, 9.5, 8, 0.6), glowcap: g(0.45, 5.2, 4, 0.8),
  stump: g(1.7, 2.4, 6, 0.6), log: g(1.3, 1.4, 6, 0.45),
  crag: g(2, 5.5, 7, 1.3), tor: g(2.5, 5.4, 10, 0.7), menhir: g(0.75, 4.6, 6, 0.5), snowrock: g(1.6, 2.6, 6, 1.1), seastack: g(4.4, 21, 15, 2, { wet: [0.4, 14] }), basalt: g(2.3, 6.5, 6.5, 1), karst: g(3.8, 19, 13, 0.9, { wet: [0, 3] }),
  mesarock: g(2, 4, 7, 0.9), hoodoo: g(1.8, 10, 9, 0.8), termite: g(0.85, 3.6, 8, 0.5),
  iceblock: g(1.7, 3.2, 6, 0.8, { wet: [0, 2] }), serac: g(2.8, 11, 9, 1.2), saltpillar: g(1.1, 3, 6, 0.4), lavarock: g(1.8, 3, 6, 1), lavaspire: g(1.5, 9, 11, 0.6), crystal: g(1.1, 4.6, 7, 1.1), riftrock: g(1.9, 12, 10, 1), fulgurite: g(0.5, 3.6, 6, 1),
  coral: g(0.9, 1.8, 3.2, 0.9, { wet: [1.2, 9] }),
  dragonrib: g(0.55, 8.5, 3, 0.7), dragonskull: g(2.4, 3.8, 9, 0.5), vertebra: g(0.95, 1.7, 3, 0.7), tusk: g(0.4, 3.8, 5, 0.6),
};
export const GROWTH_KINDS = Object.keys(GROWTH) as GrowthKind[];
export const isGrowth = (k: string): k is GrowthKind => k in GROWTH;

/** The kinds that were there before, as somebody who plants them needs them (sizes as in vale/layout.ts and frontier/layout.ts). */
const EARLIER: Readonly<Record<HomeScatterKind, GrowthDef>> = {
  tree: g(0.55, 5.5, 4.5, 0.8), pine: g(0.5, 6.5, 4.5, 1), deadtree: g(0.45, 4, 4.5, 0.9), boulder: g(1.2, 2.2, 4.5, 0.9), obsidian: g(0.9, 3, 4.5, 0.9),
  oak: g(1.3, 26, 7.4, 0.8), beech: g(0.9, 29, 6.6, 0.9), fir: g(0.8, 32, 6.6, 1), snag: g(0.75, 18, 6.6, 0.9, { wet: [0, 0.9] }), birch: g(0.45, 19, 5.6, 0.9), willow: g(1.1, 16, 8, 0.5, { wet: [0, 0.4] }), webtree: g(0.8, 28, 6.6, 0.9),
};
export const growthDef = (k: ScatterKind): GrowthDef => (isGrowth(k) ? GROWTH[k] : EARLIER[k]);

/** Things that only make sense together: a dead dragon, a ring of stones. Laid out in growthCell.ts. */
export type SetId = 'dragon' | 'stonering' | 'mammoths' | 'avenue' | 'rampart';

/** [kind, odds, smallest and largest scale]. Odds of one biome need not add up to anything. */
export type GrowthOdds = readonly [ScatterKind, number, number?, number?];
export interface BiomeGrowth {
  /** Trees and rocks on a full cell of 64 m, before they crowd each other out. Briarvale's forest has about 60. */
  per: number;
  /** 0 spread evenly … 1 only in groves, with open ground between; and how big those are, in metres. */
  grove: number; groveM: number;
  kinds: readonly GrowthOdds[];
  /** Odds that a square of 192 m of this holds one of these. */
  sets?: readonly (readonly [SetId, number])[];
}
const b = (per: number, grove: number, groveM: number, kinds: readonly GrowthOdds[], sets?: BiomeGrowth['sets']): BiomeGrowth => ({ per, grove, groveM, kinds, ...(sets ? { sets } : {}) });

/** Each country keeps to a handful of kinds: that is what makes it a country, and what keeps the models of one place few. */
export const BIOME_GROWTH: Readonly<Record<BiomeId, BiomeGrowth>> = alike({
  // ── Wet and mild ──
  meadow: b(9, 0.85, 90, [['fieldelm', 0.42, 0.85, 1.3], ['poplar', 0.2, 0.85, 1.25], ['appletree', 0.16, 0.9, 1.2], ['chestnut', 0.12, 0.85, 1.15], ['boulder', 0.1, 0.6, 1.1]]),
  downs: b(8, 0.8, 70, [['hawthorn', 0.44, 0.8, 1.35], ['fieldelm', 0.22, 0.8, 1.15], ['beech', 0.12, 0.8, 1], ['menhir', 0.05, 0.7, 1.1], ['boulder', 0.17, 0.5, 1.2]], [['stonering', 0.12], ['avenue', 0.05]]),
  broadleaf: b(56, 0.35, 60, [['chestnut', 0.36, 0.9, 1.3], ['oak', 0.2, 0.92, 1.2], ['beech', 0.16, 0.92, 1.25], ['birch', 0.1, 0.9, 1.2], ['stump', 0.06, 0.5, 0.8], ['log', 0.06, 0.8, 1.2], ['boulder', 0.06, 0.8, 1.4]]),
  oldgrowth: b(40, 0.2, 60, [['redwood', 0.38, 0.8, 1.28], ['mossoak', 0.26, 0.85, 1.25], ['fir', 0.1, 0.8, 1.1], ['stump', 0.09, 0.8, 1.3], ['log', 0.1, 0.9, 1.5], ['boulder', 0.07, 1, 1.7]]),
  marsh: b(18, 0.6, 50, [['bogcypress', 0.5, 0.75, 1.2], ['willow', 0.2, 0.8, 1.05], ['snag', 0.16, 0.6, 0.95], ['log', 0.08, 0.7, 1.1], ['stump', 0.06, 0.4, 0.7]]),
  mangrove: b(46, 0.3, 50, [['mangrove', 0.88, 0.75, 1.3], ['log', 0.06, 0.7, 1], ['shorepalm', 0.06, 0.8, 1.1]]),
  beach: b(3, 0.6, 60, [['boulder', 0.42, 0.5, 1.3], ['log', 0.22, 0.6, 1], ['seapine', 0.14, 0.7, 1], ['coral', 0.22, 0.7, 1.4]]),
  seacliff: b(11, 0.6, 60, [['seapine', 0.42, 0.75, 1.25], ['crag', 0.24, 0.7, 1.4], ['seastack', 0.2, 0.7, 1.5], ['boulder', 0.14, 0.7, 1.5]]),
  heath: b(9, 0.7, 60, [['tor', 0.2, 0.7, 1.25], ['rowan', 0.26, 0.8, 1.25], ['birch', 0.2, 0.6, 0.9], ['menhir', 0.08, 0.7, 1.15], ['boulder', 0.26, 0.6, 1.5]], [['stonering', 0.2], ['avenue', 0.08]]),
  // ── High and cold ──
  alpine: b(10, 0.75, 70, [['larch', 0.44, 0.75, 1.15], ['crag', 0.2, 0.6, 1.3], ['rowan', 0.1, 0.7, 1], ['boulder', 0.26, 0.6, 1.8]]),
  conifer: b(62, 0.3, 60, [['spruce', 0.56, 0.8, 1.3], ['fir', 0.16, 0.85, 1.1], ['larch', 0.1, 0.9, 1.15], ['snag', 0.04, 0.8, 1.1], ['log', 0.04, 0.7, 1.1], ['boulder', 0.1, 0.9, 1.8]]),
  taiga: b(40, 0.45, 60, [['snowfir', 0.72, 0.85, 1.3], ['spruce', 0.08, 0.85, 1.1], ['birch', 0.06, 0.7, 0.95], ['snowrock', 0.14, 0.7, 1.6]]),
  tundra: b(5, 0.6, 60, [['tundrabirch', 0.46, 0.8, 1.35], ['boulder', 0.3, 0.6, 1.6], ['crag', 0.1, 0.5, 0.9], ['tusk', 0.14, 0.8, 1.2]], [['mammoths', 0.14], ['stonering', 0.05]]),
  glacier: b(9, 0.7, 70, [['serac', 0.4, 0.6, 1.4], ['iceblock', 0.6, 0.6, 1.6]]),
  scree: b(22, 0.45, 45, [['crag', 0.7, 0.5, 1.5], ['boulder', 0.26, 0.7, 1.7], ['stormpine', 0.04, 0.75, 0.95]]),
  snowpeak: b(11, 0.6, 50, [['crag', 0.36, 0.7, 1.7], ['snowrock', 0.42, 0.8, 1.9], ['iceblock', 0.22, 0.7, 1.4]]),
  // ── Dry ──
  steppe: b(2.6, 0.9, 80, [['tor', 0.3, 0.5, 1], ['drythorn', 0.26, 0.9, 1.3], ['fieldelm', 0.12, 0.6, 0.85], ['menhir', 0.1, 0.6, 1], ['boulder', 0.22, 0.6, 1.4]], [['stonering', 0.08], ['avenue', 0.06]]),
  scrub: b(17, 0.5, 45, [['olive', 0.36, 0.8, 1.3], ['juniper', 0.26, 0.8, 1.25], ['drythorn', 0.16, 0.8, 1.2], ['boulder', 0.22, 0.6, 1.6]]),
  savanna: b(5, 0.6, 80, [['umbrella', 0.46, 0.8, 1.3], ['bottletree', 0.14, 0.75, 1.2], ['termite', 0.18, 0.6, 1.25], ['drythorn', 0.12, 0.9, 1.2], ['boulder', 0.1, 0.8, 1.6]]),
  dunes: b(0.9, 0.7, 90, [['mesarock', 0.34, 0.5, 1.2], ['petrified', 0.26, 0.5, 0.9], ['drythorn', 0.2, 0.7, 1], ['tusk', 0.2, 0.7, 1.1]], [['mammoths', 0.05]]),
  mesa: b(14, 0.86, 56, [['mesarock', 0.32, 0.6, 1.6], ['hoodoo', 0.16, 0.7, 1.5], ['saguaro', 0.24, 0.7, 1.3], ['cactus', 0.16, 0.7, 1.3], ['juniper', 0.12, 0.8, 1.2]]),
  saltflat: b(1.8, 0.8, 90, [['saltpillar', 0.72, 0.6, 1.5], ['petrified', 0.18, 0.5, 1], ['tusk', 0.1, 0.7, 1]], [['mammoths', 0.05]]),
  oasis: b(40, 0.35, 40, [['datepalm', 0.78, 0.75, 1.25], ['umbrella', 0.06, 0.7, 0.9], ['olive', 0.06, 0.8, 1.1], ['mesarock', 0.1, 0.5, 0.9]]),
  jungle: b(74, 0.25, 50, [['junglegiant', 0.2, 0.75, 1.25], ['treefern', 0.26, 0.8, 1.35], ['bamboo', 0.18, 0.8, 1.2], ['shorepalm', 0.16, 0.85, 1.25], ['figruin', 0.05, 0.8, 1.1], ['karst', 0.05, 0.7, 1.4], ['log', 0.06, 0.9, 1.3], ['boulder', 0.04, 0.8, 1.5]]),
  // ── Where something is wrong ──
  gloam: b(44, 0.35, 45, [['gloamtree', 0.5, 0.75, 1.3], ['glowcap', 0.24, 0.7, 1.4], ['giantcap', 0.12, 0.7, 1.3], ['stump', 0.06, 0.5, 0.9], ['boulder', 0.08, 0.7, 1.4]]),
  blight: b(17, 0.5, 50, [['blighttree', 0.52, 0.75, 1.25], ['snag', 0.14, 0.5, 0.9], ['giantcap', 0.1, 0.5, 0.8], ['stump', 0.1, 0.4, 0.7], ['boulder', 0.14, 0.7, 1.3]]),
  ashland: b(22, 0.5, 50, [['burnttree', 0.62, 0.7, 1.3], ['lavarock', 0.14, 0.5, 1.1], ['stump', 0.08, 0.3, 0.6], ['basalt', 0.08, 0.5, 1], ['obsidian', 0.08, 0.7, 1.3]]),
  lavafield: b(18, 0.5, 45, [['lavarock', 0.5, 0.6, 1.7], ['basalt', 0.16, 0.6, 1.3], ['obsidian', 0.2, 0.8, 1.9], ['lavaspire', 0.14, 0.6, 1.3]]),
  stormrock: b(20, 0.5, 45, [['crag', 0.3, 0.7, 1.6], ['basalt', 0.24, 0.7, 1.5], ['stormpine', 0.24, 0.8, 1.15], ['fulgurite', 0.14, 0.7, 1.5], ['crystal', 0.08, 0.5, 0.9]]),
  badlands: b(9, 0.86, 60, [['hoodoo', 0.3, 0.6, 1.6], ['mesarock', 0.24, 0.6, 1.4], ['petrified', 0.18, 0.7, 1.3], ['dragonrib', 0.1, 0.6, 1.2], ['vertebra', 0.1, 0.8, 1.5], ['burnttree', 0.08, 0.6, 0.9]], [['dragon', 0.5]]),
  rift: b(19, 0.8, 46, [['riftrock', 0.32, 0.7, 1.5], ['crystal', 0.36, 0.6, 1.7], ['petrified', 0.08, 0.7, 1.2], ['fulgurite', 0.1, 0.8, 1.6], ['basalt', 0.14, 0.7, 1.3]], [['rampart', 0.2]]),
}, {
  // Eastwood Vale: oak, beech and birch, all of them red, copper or gold.
  copperwood: b(58, 0.22, 64, [['redoak', 0.36, 0.65, 1.1], ['goldbeech', 0.32, 0.75, 1.1], ['goldbirch', 0.14, 0.8, 1.15], ['stump', 0.03, 0.5, 0.9], ['log', 0.07, 0.7, 1.2], ['boulder', 0.08, 0.6, 1.6]]),
  // Trees of an ordinary size, or nobody would see how large the others are.
  greatwood: b(30, 0.45, 66, [['beech', 0.3, 0.45, 0.8], ['mossoak', 0.2, 0.5, 0.85], ['fieldelm', 0.13, 0.6, 1], ['silverbirch', 0.12, 0.6, 0.95], ['violetthorn', 0.12, 0.9, 1.35], ['log', 0.07, 0.8, 1.4], ['boulder', 0.06, 0.7, 1.6]]),
  greatglade: b(3.4, 0.8, 90, [['violetthorn', 0.34, 0.9, 1.4], ['silverbirch', 0.26, 0.6, 0.95], ['beech', 0.14, 0.5, 0.75], ['log', 0.1, 0.8, 1.3], ['boulder', 0.16, 0.6, 1.5]]),
  valemead: b(3, 0.88, 110, [['redoak', 0.34, 0.7, 1.05], ['goldbirch', 0.3, 0.8, 1.1], ['windthorn', 0.12, 0.7, 1.2], ['boulder', 0.24, 0.5, 1.4]]),
  larchwood: b(56, 0.35, 60, [['spruce', 0.44, 0.75, 1.25], ['larch', 0.2, 0.85, 1.1], ['goldbirch', 0.14, 0.8, 1.1], ['goldbeech', 0.08, 0.7, 0.95], ['snag', 0.04, 0.8, 1.1], ['boulder', 0.1, 0.9, 1.8]]),
  // The Western Moors: not one tree. What stands up is stone.
  moorheath: b(5, 0.75, 60, [['tor', 0.04, 0.9, 1.4], ['crag', 0.2, 0.5, 1.3], ['menhir', 0.05, 0.7, 1.15], ['boulder', 0.71, 0.5, 1.7]], [['avenue', 0.16]]),
  silvergrass: b(2, 0.85, 80, [['crag', 0.2, 0.5, 1.1], ['boulder', 0.72, 0.5, 1.5], ['menhir', 0.08, 0.6, 1]], [['avenue', 0.06]]),
  // The Western Cape: thorns bent by the wind, one here and one there.
  sheepdown: b(2.6, 0.85, 90, [['windthorn', 0.5, 0.6, 1.1], ['boulder', 0.5, 0.5, 1.3]]), wetsand: b(1.5, 0.7, 60, [['boulder', 0.6, 0.5, 1.3], ['log', 0.4, 0.6, 1]]),
  // The Southwest Cape.
  chalkdown: b(2.4, 0.85, 90, [['seapine', 0.45, 0.6, 1], ['windthorn', 0.45, 0.5, 0.9], ['boulder', 0.1, 0.5, 1]]), chalkcliff: b(4, 0.6, 60, [['seapine', 0.7, 0.7, 1.1], ['windthorn', 0.3, 0.5, 0.9]]),
});

/** Where a country's ground carries something else than the same ground does elsewhere. */
const GROWTH_IN: Partial<Record<RegionId, Partial<Record<BiomeId, BiomeGrowth>>>> = {
  // A coast where nothing straight grows: thorns and pines the wind has bent, one at a time, rock, and old stumps the peat gives back. Something every few steps, and nothing one cannot see over.
  skerrow: {
    heath: b(24, 0.5, 45, [['hawthorn', 0.24, 0.5, 0.95], ['boulder', 0.32, 0.5, 1.4], ['tor', 0.12, 0.55, 1.15], ['seapine', 0.07, 0.45, 0.75], ['stump', 0.08, 0.35, 0.6], ['crag', 0.09, 0.4, 0.8], ['rowan', 0.04, 0.55, 0.8], ['menhir', 0.04, 0.6, 1]], [['stonering', 0.2], ['avenue', 0.08]]),
    tundra: b(16, 0.45, 45, [['boulder', 0.44, 0.5, 1.5], ['crag', 0.24, 0.5, 1], ['tundrabirch', 0.2, 0.5, 0.9], ['tor', 0.12, 0.5, 0.9]], [['stonering', 0.05]]),
    marsh: b(14, 0.5, 40, [['stump', 0.34, 0.35, 0.7], ['log', 0.22, 0.6, 1], ['boulder', 0.18, 0.5, 1], ['hawthorn', 0.1, 0.5, 0.8], ['tundrabirch', 0.08, 0.6, 1], ['snag', 0.08, 0.35, 0.55]]),
    seacliff: b(14, 0.55, 50, [['seapine', 0.2, 0.5, 0.85], ['crag', 0.3, 0.6, 1.3], ['seastack', 0.2, 0.7, 1.5], ['boulder', 0.3, 0.6, 1.5]]),
    beach: b(6, 0.5, 45, [['boulder', 0.55, 0.5, 1.3], ['log', 0.35, 0.6, 1.1], ['coral', 0.1, 0.7, 1.2]]),
  },
  // A clearing in the jungle is one: ferns and fallen trunks, and what stands behind it is seen.
  jadewater: { meadow: b(8, 0.6, 45, [['treefern', 0.36, 0.45, 0.75], ['boulder', 0.34, 0.5, 1.2], ['log', 0.3, 0.7, 1.1]]) },
};
/** The second world's countries (frontline/lands/): where there is forest it is a wall of trees, and one sees the next clearing only when one stands in it. */
const WATERSIDE = b(12, 0.72, 50, [['mossoak', 0.44, 0.5, 0.9], ['hawthorn', 0.2, 0.7, 1.15], ['fieldelm', 0.1, 0.7, 1], ['poplar', 0.05, 0.7, 1], ['willow', 0.05, 0.75, 1], ['log', 0.08, 0.7, 1.1], ['stump', 0.08, 0.4, 0.7]]);
/** A few stands of very old oaks, far apart, one's own height through the trunk, with fallen ones between them. */
const VETERANS = b(15, 0.1, 60, [['mossoak', 0.66, 1.25, 1.75], ['beech', 0.12, 1.05, 1.3], ['log', 0.1, 1.2, 1.8], ['boulder', 0.08, 0.9, 1.8], ['stump', 0.04, 0.9, 1.3]]);
const MOORSIDE = b(4, 0.7, 50, [['boulder', 0.8, 0.5, 1.3], ['stump', 0.2, 0.3, 0.5]]), BARE_SCREE = b(20, 0.45, 45, [['crag', 0.66, 0.5, 1.5], ['boulder', 0.34, 0.7, 1.7]]), CAPE_CLIFF = b(7, 0.6, 60, [['crag', 0.5, 0.5, 1.1], ['boulder', 0.5, 0.6, 1.4]]);
const FRONT_GROWTH: Readonly<Record<string, Partial<Record<BiomeId, BiomeGrowth>>>> = {
  f_strand: { oldgrowth: VETERANS, marsh: WATERSIDE, meadow: b(3, 0.85, 90, [['seapine', 0.4, 0.7, 1.1], ['hawthorn', 0.3, 0.7, 1.1], ['boulder', 0.3, 0.6, 1.3]]), heath: b(6, 0.7, 60, [['hawthorn', 0.4, 0.6, 1.1], ['seapine', 0.2, 0.6, 1], ['boulder', 0.4, 0.6, 1.4]]), broadleaf: b(44, 0.4, 56, [['mossoak', 0.38, 0.6, 1.05], ['beech', 0.36, 0.7, 1.05], ['oak', 0.1, 0.85, 1.05], ['stump', 0.04, 0.5, 0.9], ['log', 0.05, 0.7, 1.1], ['boulder', 0.07, 0.6, 1.4]]) },
  // Open fields with a tree here and there, and small woods that end where the field begins.
  f_longgrass: { oldgrowth: VETERANS, marsh: WATERSIDE, meadow: b(2.4, 0.92, 120, [['mossoak', 0.34, 0.7, 1.05], ['fieldelm', 0.26, 0.85, 1.2], ['hawthorn', 0.24, 0.8, 1.2], ['boulder', 0.16, 0.5, 1.1]]), broadleaf: b(58, 0.18, 60, [['mossoak', 0.38, 0.6, 1.05], ['beech', 0.36, 0.7, 1.05], ['oak', 0.1, 0.85, 1.05], ['stump', 0.04, 0.5, 0.9], ['log', 0.05, 0.7, 1.1], ['boulder', 0.07, 0.6, 1.4]]) },
  f_underbough: { oldgrowth: VETERANS, marsh: WATERSIDE, broadleaf: b(72, 0.2, 70, [['mossoak', 0.38, 0.6, 1.05], ['beech', 0.36, 0.7, 1.05], ['oak', 0.1, 0.85, 1.05], ['stump', 0.04, 0.5, 0.9], ['log', 0.05, 0.7, 1.1], ['boulder', 0.07, 0.6, 1.4]]), meadow: b(5, 0.8, 60, [['mossoak', 0.4, 0.6, 0.9], ['hawthorn', 0.34, 0.8, 1.2], ['log', 0.1, 0.7, 1.1], ['boulder', 0.16, 0.6, 1.2]]) },
  // Birches by the water instead of willows, for their leaves are off earlier.
  f_forest: { marsh: b(14, 0.7, 50, [['silverbirch', 0.5, 0.7, 1.1], ['willow', 0.2, 0.7, 1], ['log', 0.2, 0.7, 1.2], ['boulder', 0.1, 0.5, 1.2]]) },
  f_eastwood: { marsh: b(16, 0.7, 50, [['goldbirch', 0.5, 0.7, 1.1], ['redoak', 0.16, 0.6, 0.85], ['log', 0.18, 0.7, 1.2], ['stump', 0.06, 0.4, 0.7], ['boulder', 0.1, 0.5, 1.2]]) },
  // No tree anywhere on the moors, not by the water and not under a wall; on the cape only thorns.
  f_moor: { marsh: MOORSIDE, scree: BARE_SCREE }, f_moorhigh: { marsh: MOORSIDE, scree: BARE_SCREE },
  f_westcape: { marsh: b(5, 0.7, 50, [['windthorn', 0.4, 0.6, 1], ['boulder', 0.4, 0.5, 1.2], ['log', 0.2, 0.7, 1]]), scree: BARE_SCREE, seacliff: CAPE_CLIFF }, f_westshore: { scree: BARE_SCREE, seacliff: CAPE_CLIFF, sheepdown: b(1, 0.8, 80, [['boulder', 1, 0.5, 1.2]]) },
  f_southcape: { beach: b(1.5, 0.6, 60, [['log', 0.6, 0.6, 1], ['boulder', 0.4, 0.5, 1]]), scree: BARE_SCREE },
  f_falls: { conifer: b(78, 0.34, 66, [['spruce', 0.6, 0.7, 1.35], ['fir', 0.18, 0.7, 1.1], ['larch', 0.07, 0.9, 1.15], ['snag', 0.03, 0.8, 1.1], ['log', 0.05, 0.7, 1.1], ['boulder', 0.07, 0.9, 1.8]]), oldgrowth: b(52, 0.25, 60, [['mossoak', 0.4, 0.8, 1.2], ['fir', 0.36, 0.7, 1.1], ['log', 0.12, 0.9, 1.4], ['boulder', 0.12, 1, 1.7]]) },
  f_shoulder: { oldgrowth: VETERANS, marsh: WATERSIDE, conifer: b(66, 0.4, 60, [['spruce', 0.5, 0.75, 1.25], ['fir', 0.14, 0.8, 1.1], ['larch', 0.22, 0.85, 1.15], ['snag', 0.05, 0.8, 1.1], ['boulder', 0.09, 0.9, 1.8]]) },
  f_fen: { oldgrowth: VETERANS, marsh: WATERSIDE, meadow: b(4, 0.8, 70, [['mossoak', 0.7, 0.6, 0.95], ['hawthorn', 0.3, 0.7, 1]]) },
  f_teeth: {
    seacliff: b(30, 0.45, 44, [['seastack', 0.44, 0.7, 1.9], ['crag', 0.26, 0.6, 1.5], ['boulder', 0.2, 0.6, 1.6], ['seapine', 0.1, 0.6, 1]]),
    heath: b(20, 0.5, 44, [['seastack', 0.3, 0.6, 1.6], ['crag', 0.24, 0.6, 1.2], ['boulder', 0.26, 0.5, 1.4], ['seapine', 0.14, 0.6, 1], ['tor', 0.06, 0.6, 1]]),
    beach: b(10, 0.55, 44, [['seastack', 0.34, 0.6, 1.6], ['boulder', 0.36, 0.5, 1.3], ['log', 0.14, 0.6, 1.1], ['coral', 0.16, 0.7, 1.3]]),
  },
  f_steps: { oldgrowth: b(46, 0.35, 50, [['mossoak', 0.4, 0.7, 1.1], ['beech', 0.34, 0.75, 1.1], ['redwood', 0.06, 0.7, 0.9], ['log', 0.1, 0.8, 1.2], ['boulder', 0.1, 0.7, 1.4]]) },
};
/** The countries of the zones round the coast that have something of their own on this kind of ground: there a wood is theirs from afar, too, and where they have no tree the horizon has none. */
const NEARBY: ReadonlySet<string> = new Set(Object.values(NEAR_ZONES).flatMap((z) => z.countries.map((c) => c.id)));
export const ownAfar = (biome: BiomeId, region: RegionId | null | undefined): RegionId | undefined => (region && NEARBY.has(region) && FRONT_GROWTH[region]?.[biome] ? region : undefined);
/** What a wood is drawn with from kilometres away, where nobody asks any more whose country it is; `of`: what `ownAfar` says. */
export const growthAfar = (biome: BiomeId, of?: RegionId): BiomeGrowth => (AT_HOME ? undefined : of ? FRONT_GROWTH[of]?.[biome] : ['f_longgrass', 'f_fen', 'f_shoulder', 'f_strand'].map((r) => FRONT_GROWTH[r]?.[biome]).find((g) => g)) ?? BIOME_GROWTH[biome];
export const growthOf = (biome: BiomeId, region: RegionId | null | undefined): BiomeGrowth => (region ? (GROWTH_IN[region] ?? FRONT_GROWTH[region])?.[biome] : undefined) ?? BIOME_GROWTH[biome];
