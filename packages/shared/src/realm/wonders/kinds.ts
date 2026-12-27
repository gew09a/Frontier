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
  /** Seen from close by only: what belongs to the large thing and is not one. */
  small?: true;
  of: RegionId;
}
const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h });

export const WONDER_KINDS = {
  // Gloamwood
  unlit_tree: { foot: round(9, 42), how: 'grown', trod: 12, of: 'gloamwood' }, boring_bar: { foot: box(1.35, 4.3, 2.2), trod: 4, small: true, of: 'gloamwood' },
} as const satisfies Readonly<Record<string, WonderKind>>;
export type WonderStructureKind = keyof typeof WONDER_KINDS;
export const WONDER_NAMES = Object.keys(WONDER_KINDS) as WonderStructureKind[];
const from = <T>(pick: (k: WonderKind) => T): Record<WonderStructureKind, T> => Object.fromEntries(WONDER_NAMES.map((n) => [n, pick(WONDER_KINDS[n])])) as Record<WonderStructureKind, T>;
export const WONDER_FOOTPRINTS: Readonly<Record<WonderStructureKind, Footprint>> = from((k) => k.foot);
export const WONDER_STANDS: Readonly<Record<WonderStructureKind, 'level' | 'grown' | 'lies' | 'along'>> = from((k) => k.how ?? 'level');
