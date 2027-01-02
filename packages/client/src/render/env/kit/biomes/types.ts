import type { GrowthKind, ScatterKind } from '@frontier/shared';
import type { Prop } from '../prop.ts';

/** 0 near, 1 far (from about 45 m), 2 on the horizon (from about 150 m): an outline and a colour. */
export type Level = 0 | 1 | 2;

/** Lies or grows about and gets in nobody's way: no collider, and only the client knows of it. */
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
/** Growth that stands beside living lava and is still hot under its skin. As large as its cold twin, and only the client knows of the difference (continent/banks.ts). */
export type WarmKind = 'hotrock' | 'hottree' | 'hotspire';

/** What covers the ground by the thousand, round the player. White: the country gives it its colour. */
export type CoverId = 'lawn' | 'grass' | 'turfgrass' | 'tallgrass' | 'plumes' | 'flowers' | 'bells' | 'spires' | 'fern' | 'heather' | 'reeds' | 'moss' | 'clover' | 'litter' | 'pebbles' | 'thornweed' | 'cinderweed' | 'seagrass' | 'glowcaps';

export interface WildEntry {
  /** How many looks a seed picks from: `seed % variants`. */
  variants: number;
  build(variant: number, level: Level): Prop;
}
/** Everything the continent is planted with, old kinds and new. */
export type WildKind = ScatterKind | DressKind | WarmKind;
export type { GrowthKind };
