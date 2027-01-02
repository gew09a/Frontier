import type { BiomeId } from '../../continent/api.ts';
import { alike } from '../../continent/nearBiomes.ts';

/**
 * Bushes, stones and whatever else lies about: no collider, and for a long time only the page knew of it. Now the server asks as well, for whoever crouches in a
 * bush is not to be seen (frontline/deep). The models are in client/src/render/env/kit/biomes.
 */
/** Lies or grows about and gets in nobody's way: no collider, one pushes through. */
export type DressKind =
  // Bushes
  | 'hazel' | 'gorse' | 'heatherbush' | 'dwarfpine' | 'berrybush' | 'snowbush' | 'sage' | 'drybush' | 'tumbleweed' | 'agave' | 'pricklypear' | 'laurel' | 'bigleaf' | 'fernclump' | 'thornbush' | 'cinderbush' | 'blightbush' | 'thicket'
  // Stones
  | 'stones' | 'mossstones' | 'redstones' | 'blackstones' | 'emberstones' | 'icechips' | 'saltplates' | 'crystalbuds'
  // What is left of things
  | 'twigs' | 'driftwood' | 'bones' | 'skull'
  // Fungi
  | 'mushrooms' | 'gloomshrooms' | 'pustules'
  // At the water
  | 'lilypads' | 'papyrus' | 'knees' | 'breathers' | 'seaweed' | 'wrack' | 'kelp' | 'shells'
  // Fire
  | 'firecrack' | 'crustplates' | 'levee' | 'ropes'
  // Under roads
  | 'drystone' | 'highwall'
  // On paths up a slope
  | 'trailstep' | 'parapet'
  // Under walls of rock
  | 'fallen'
  // Against whatever stands there
  | 'drift' | 'leafdrift' | 'nettles' | 'ivy' | 'charred' | 'masonry' | 'rubbleheap' | 'creepers' | 'leaning'
  // Where a wood ends, along ways, and where people have camped
  | 'tussock' | 'sapling' | 'deadbough' | 'stumps' | 'campwaste';

/** [what, how many on a cell of 64 m, smallest and largest scale, how much it keeps to patches 0..1]. */
export type DressOdds = readonly [DressKind, number, number, number, number];
/** Least and greatest depth of water a thing lies in; a least of 0 will do with dry ground. Left out of the list: dry ground only. */
export const DRESS_WET: Readonly<Partial<Record<DressKind, readonly [least: number, most: number]>>> = {
  lilypads: [0.25, 2], papyrus: [0, 0.8], knees: [0, 0.7], breathers: [0, 0.35], seaweed: [0, 0.5], wrack: [0, 0.6], kelp: [1.8, 12], shells: [0, 0.4],
};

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
  greatwood: [['fernclump', 34, 0.8, 1.8, 0.4], ['hazel', 9, 0.8, 1.4, 0.6], ['mossstones', 12, 0.8, 1.8, 0.3], ['mushrooms', 18, 1, 2.4, 0.6], ['twigs', 10, 0.9, 1.6, 0]],
  greatglade: [['hazel', 2, 0.8, 1.3, 0.7], ['fernclump', 10, 0.8, 1.5, 0.6], ['mushrooms', 6, 0.9, 2, 0.6], ['mossstones', 6, 0.7, 1.5, 0.3]],
  copperwood: [['hazel', 1.5, 0.7, 1.2, 0.7], ['fernclump', 6, 0.7, 1.1, 0.6], ['mushrooms', 9, 0.8, 1.7, 0.6], ['mossstones', 12, 0.7, 1.7, 0.3], ['twigs', 14, 0.7, 1.4, 0]],
  moorheath: [['heatherbush', 84, 0.8, 1.7, 0.35], ['stones', 14, 0.7, 1.8, 0.4], ['skull', 0.5, 0.8, 1, 0]], silvergrass: [['stones', 7, 0.6, 1.6, 0.4], ['heatherbush', 8, 0.6, 1.1, 0.7], ['skull', 0.6, 0.8, 1.1, 0]],
  sheepdown: [['stones', 8, 0.6, 1.4, 0.5], ['gorse', 3, 0.5, 0.9, 0.9]], wetsand: [['shells', 14, 0.7, 1.3, 0.6], ['driftwood', 6, 0.6, 1.4, 0.4], ['wrack', 7, 0.7, 1.5, 0.6], ['stones', 6, 0.6, 1.3, 0.7]],
  chalkdown: [['stones', 9, 0.6, 1.4, 0.5], ['gorse', 3, 0.5, 0.9, 0.9]],
});
