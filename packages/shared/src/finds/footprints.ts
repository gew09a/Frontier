import type { Footprint } from '../frontier/layout.ts';

/** What stands at finds and nowhere else. Models: client/src/render/env/continent/finds/models/. Fronts look towards +z. */
export type FindStructureKind =
  | 'f_cairn' | 'f_pennant' | 'f_wagon' | 'f_spill' | 'f_ribs' | 'f_cloak' | 'f_trapdoor' | 'f_strongbox' | 'f_dugout' | 'f_lookout' | 'f_raft'
  | 'f_page' | 'f_carved' | 'f_grave' | 'f_bottle' | 'f_notice' | 'f_shrine' | 'f_basin' | 'f_ribbons' | 'f_idol' | 'f_asking' | 'f_bell' | 'f_snare' | 'f_hive' | 'f_nest' | 'f_mound'
  | 'f_herb' | 'f_ore' | 'f_fruit' | 'f_rod' | 'f_goat' | 'f_bones' | 'f_dice' | 'f_winch';
const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h }), none: Footprint = { k: 'none' };
export const FIND_FOOTPRINTS: Readonly<Record<FindStructureKind, Footprint>> = {
  f_cairn: round(0.8, 1.5), f_pennant: round(0.12, 1.5), f_wagon: box(1.2, 2.2, 1.5), f_spill: none, f_ribs: box(1.3, 3, 1.5), f_cloak: none, f_trapdoor: none, f_strongbox: round(0.5, 0.8), f_dugout: none, f_lookout: round(0.55, 0.9), f_raft: none,
  f_page: round(0.2, 1.3), f_carved: round(0.6, 2.4), f_grave: round(0.25, 1.1), f_bottle: round(0.7, 1), f_notice: round(0.2, 1.5), f_shrine: box(0.6, 0.55, 2.4), f_basin: round(1, 0.7), f_ribbons: round(0.35, 1.5), f_idol: round(0.75, 2.8), f_asking: round(1.2, 3), f_bell: round(0.3, 1.5), f_snare: none, f_hive: round(0.55, 1.5), f_nest: round(1.1, 0.9), f_mound: round(2.6, 2.4),
  f_herb: none, f_ore: round(0.9, 1.3), f_fruit: round(0.6, 1.4), f_rod: none, f_goat: none, f_bones: none, f_dice: round(0.5, 0.8), f_winch: box(1.1, 0.5, 2.6),
};
