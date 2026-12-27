import type { Footprint } from '../../frontier/layout.ts';
import type { RegionId } from '../../continent/api.ts';

/**
 * What the places from Skerrow to the Riven are known for, one line each: what one runs into, and by what else it differs from an ordinary
 * thing. Footprints, how it stands on a slope, how far off it is seen and the ground trodden round it all come from here, the models from
 * client/src/render/env/kit/wonders/<country>.ts. Everything of a country is one draw call (kit/wonders/index.ts). The older three countries have
 * theirs among the ordinary kinds (frontier/layout.ts).
 */
export interface WonderKind {
  foot: Footprint;
  /** `level` if nothing is said (sense/stand.ts). */
  how?: 'grown' | 'lies' | 'along';
  /** So many metres of ground round its middle are trodden. */
  trod?: number;
  /** Looks it has; one if nothing is said. */
  looks?: number;
  /** Lies in the water, its own zero so many metres over it. */
  float?: number;
  /** Seen from close by only: what belongs to the large thing and is not one. */
  small?: true;
  of: RegionId;
}
const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h }), gate = (open: number, hx: number, hz: number, h: number): Footprint => ({ k: 'gate', open, hx, hz, h });

export const WONDER_KINDS = {
  // Skerrow
  charlotte: { foot: box(4.4, 17.4, 25), float: 0, of: 'skerrow' }, cape_light: { foot: round(5.2, 30), trod: 7, of: 'skerrow' }, salt_chapel: { foot: box(4.6, 5.8, 13), trod: 6.6, of: 'skerrow' }, odd_grave: { foot: box(0.95, 0.4, 2.4), trod: 2.6, small: true, of: 'skerrow' }, wreckers_kettle: { foot: round(2.9, 8), trod: 6, of: 'skerrow' }, moored_smack: { foot: box(2.4, 6.4, 7.4), trod: 5, of: 'skerrow' },
  drowned_gate: { foot: gate(2, 4.4, 1.2, 13), trod: 5, of: 'skerrow' }, glass_crown: { foot: round(2.5, 11), trod: 4, of: 'skerrow' }, crab_hull: { foot: gate(1.85, 3.2, 5.6, 5), trod: 4, of: 'skerrow' }, egg_stack: { foot: round(4.7, 11), trod: 6, of: 'skerrow' }, moved_house: { foot: box(3.5, 3.1, 6.6), trod: 5, of: 'skerrow' }, first_box: { foot: box(2.4, 1.5, 4.6), trod: 4, of: 'skerrow' },
  tipped_pot: { foot: box(2.8, 2.9, 5), trod: 5, of: 'skerrow' }, bow_lady: { foot: box(1.5, 2.2, 11), trod: 5, of: 'skerrow' }, cliff_door: { foot: box(6.4, 2.6, 11), trod: 6, of: 'skerrow' }, needle_stack: { foot: round(4.4, 17), trod: 6, of: 'skerrow' }, dusk_gate: { foot: gate(2, 3.4, 0.75, 8.2), trod: 4, of: 'skerrow' }, blow_organ: { foot: box(4.4, 1.3, 14), trod: 5, of: 'skerrow' },
  // Gloamwood
  unlit_tree: { foot: round(9, 42), how: 'grown', trod: 12, of: 'gloamwood' }, boring_bar: { foot: box(1.35, 4.3, 2.2), trod: 4, small: true, of: 'gloamwood' },
} as const satisfies Readonly<Record<string, WonderKind>>;
export type WonderStructureKind = keyof typeof WONDER_KINDS;
export const WONDER_NAMES = Object.keys(WONDER_KINDS) as WonderStructureKind[];
const from = <T>(pick: (k: WonderKind) => T): Record<WonderStructureKind, T> => Object.fromEntries(WONDER_NAMES.map((n) => [n, pick(WONDER_KINDS[n])])) as Record<WonderStructureKind, T>;
export const WONDER_FOOTPRINTS: Readonly<Record<WonderStructureKind, Footprint>> = from((k) => k.foot);
export const WONDER_STANDS: Readonly<Record<WonderStructureKind, 'level' | 'grown' | 'lies' | 'along'>> = from((k) => k.how ?? 'level');
