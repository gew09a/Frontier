import type { Footprint } from '../frontier/layout.ts';

/** Models that only stand in settlements of the continent, besides everything the older towns are made of. */
export type CityStructureKind = 'watch_house' | 'stables' | 'warehouse' | 'harbour_house' | 'fine_house' | 'quay' | 'jetty' | 'bridge' | 'steps' | 'worksite' | 'garden' | 'crane' | 'boat' | 'bench' | 'low_wall'
  /** Between two houses: over an alley, and into a yard. */
  | 'alley_arch' | 'yard_gate';

export const CITY_FOOTPRINTS: Readonly<Record<CityStructureKind, Footprint>> = {
  watch_house: { k: 'box', hx: 3, hz: 2.8, h: 9 }, stables: { k: 'box', hx: 5.2, hz: 3.2, h: 5.4 }, warehouse: { k: 'box', hx: 5, hz: 4, h: 7.5 }, harbour_house: { k: 'box', hx: 4.6, hz: 3.4, h: 7 }, fine_house: { k: 'box', hx: 2.6, hz: 2.6, h: 10 },
  // What one walks on, or over.
  quay: { k: 'none' }, jetty: { k: 'none' }, bridge: { k: 'none' }, steps: { k: 'none' }, garden: { k: 'none' }, boat: { k: 'none' },
  worksite: { k: 'box', hx: 3.4, hz: 3.5, h: 5 }, crane: { k: 'circle', r: 1.2, h: 6 }, bench: { k: 'box', hx: 0.9, hz: 0.3, h: 0.6 }, low_wall: { k: 'box', hx: 2, hz: 0.28, h: 1.1 },
  alley_arch: { k: 'none' }, yard_gate: { k: 'gate', open: 0.9, hx: 1.4, hz: 0.26, h: 2.2 },
};
