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
const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h }), gate = (open: number, hx: number, hz: number, h: number): Footprint => ({ k: 'gate', open, hx, hz, h }), none: Footprint = { k: 'none' };

export const WONDER_KINDS = {
  // Skerrow
  charlotte: { foot: box(4.4, 17.4, 25), float: 0, of: 'skerrow' }, cape_light: { foot: round(5.2, 30), trod: 7, of: 'skerrow' }, salt_chapel: { foot: box(4.6, 5.8, 13), trod: 6.6, of: 'skerrow' }, odd_grave: { foot: box(0.95, 0.4, 2.4), trod: 2.6, small: true, of: 'skerrow' }, wreckers_kettle: { foot: round(2.9, 8), trod: 6, of: 'skerrow' }, moored_smack: { foot: box(2.4, 6.4, 7.4), trod: 5, of: 'skerrow' },
  drowned_gate: { foot: gate(2, 4.4, 1.2, 13), trod: 5, of: 'skerrow' }, glass_crown: { foot: round(2.5, 11), trod: 4, of: 'skerrow' }, crab_hull: { foot: gate(1.85, 3.2, 5.6, 5), trod: 4, of: 'skerrow' }, egg_stack: { foot: box(6.4, 3, 11), trod: 6, of: 'skerrow' }, moved_house: { foot: box(3.5, 3.1, 6.6), trod: 5, of: 'skerrow' }, first_box: { foot: box(5.6, 0.8, 10.4), trod: 4, of: 'skerrow' },
  tipped_pot: { foot: box(2.8, 2.9, 5), trod: 5, of: 'skerrow' }, bow_lady: { foot: box(1.5, 2.2, 11), trod: 5, of: 'skerrow' }, cliff_door: { foot: box(7.4, 3.4, 13.4), trod: 6, of: 'skerrow' }, needle_stack: { foot: round(4.4, 17), trod: 6, of: 'skerrow' }, dusk_gate: { foot: gate(2, 3.4, 0.75, 8.2), trod: 4, of: 'skerrow' }, blow_organ: { foot: box(4.4, 1.3, 14), trod: 5, of: 'skerrow' }, tied_boat: { foot: box(1.5, 3.3, 2), trod: 3, of: 'skerrow' }, sky_rope: { foot: round(0.32, 60), trod: 2.4, of: 'skerrow' },
  // Dawnreach
  straw_marshal: { foot: box(1.7, 2.9, 10), trod: 5, of: 'dawnreach' }, stacked_hearths: { foot: box(1.9, 0.95, 12.5), trod: 5, of: 'dawnreach' }, hop_tent: { foot: none, trod: 4, of: 'dawnreach' }, letter_elm: { foot: round(2.3, 30), how: 'grown', trod: 7, of: 'dawnreach' }, coat_willow: { foot: round(2, 11), how: 'grown', trod: 5, of: 'dawnreach' }, barge_scale: { foot: box(2.4, 1.7, 14), trod: 8, of: 'dawnreach' },
  rain_throne: { foot: box(3.5, 3.3, 10), trod: 6, of: 'dawnreach' }, cow_notice: { foot: box(4.2, 0.5, 8), trod: 5, of: 'dawnreach' }, painted_house: { foot: box(5.4, 0.4, 8.8), trod: 5, of: 'dawnreach' }, box_swan: { foot: round(4, 8.6), trod: 5.4, of: 'dawnreach' }, stained_sheet: { foot: none, trod: 5, of: 'dawnreach' }, ticket_lamps: { foot: round(3.5, 6.6), trod: 5, of: 'dawnreach' },
  nameless_lugger: { foot: box(2.6, 7.2, 13), trod: 4, of: 'dawnreach' }, antler_seat: { foot: round(3.2, 7), trod: 5, of: 'dawnreach' }, poplar_beacon: { foot: round(3.5, 20), trod: 6, of: 'dawnreach' }, lamp_dredger: { foot: box(4.2, 4.4, 8.6), trod: 5, of: 'dawnreach' }, white_stone: { foot: round(4.1, 8), trod: 6, of: 'dawnreach' }, pointing_saint: { foot: box(1.8, 1.8, 11.4), trod: 4, of: 'dawnreach' },
  last_milestone: { foot: box(1.65, 0.8, 7.6), trod: 3, of: 'dawnreach' }, great_wagon: { foot: box(2, 3.7, 7), trod: 4, of: 'dawnreach' },
  // The Highmarch
  cow_gate: { foot: gate(2.2, 3.5, 0.5, 6.4), trod: 4, looks: 2, of: 'highmarch' }, unfinished_broch: { foot: round(5.6, 10), trod: 7, of: 'highmarch' }, song_tower: { foot: box(2.6, 2.6, 16), trod: 7, of: 'highmarch' }, yard_higher: { foot: box(9.6, 1.4, 8.6), trod: 6, of: 'highmarch' }, verse_cairn: { foot: round(3, 8.2), trod: 5, of: 'highmarch' }, posy_behind: { foot: box(1.8, 1.7, 9.6), trod: 4, of: 'highmarch' },
  old_tip: { foot: round(5.2, 9), how: 'along', trod: 6, of: 'highmarch' }, wedding_table: { foot: box(0.95, 11.5, 1.3), trod: 5, of: 'highmarch' }, red_tent: { foot: round(4.4, 10), trod: 6, of: 'highmarch' }, sorted_stones: { foot: box(6.4, 1.8, 3.8), trod: 5, of: 'highmarch' }, pit_wheel: { foot: box(2.4, 3.6, 13.4), trod: 6, of: 'highmarch' }, stone_chair: { foot: box(6.7, 4.7, 15), trod: 8, of: 'highmarch' },
  two_rocks: { foot: box(4.7, 2.4, 8.6), trod: 5, of: 'highmarch' }, north_stones: { foot: gate(3.2, 7.4, 1.7, 22), trod: 8, of: 'highmarch' }, helmet_nest: { foot: round(3.2, 6.9), trod: 5, of: 'highmarch' }, seated_giant: { foot: box(3.2, 3.6, 11), trod: 7, of: 'highmarch' }, wall_throne: { foot: box(4.6, 2.2, 7), trod: 5, of: 'highmarch' }, carved_cliff: { foot: box(10.2, 3, 13.4), trod: 7, of: 'highmarch' },
  // The Amberveldt
  strata_rick: { foot: box(3.6, 2.8, 13.4), trod: 5, of: 'amberveldt' }, hay_bank: { foot: round(4.8, 12.4), trod: 7, of: 'amberveldt' }, cold_forge: { foot: box(4, 3.5, 10.6), trod: 6, of: 'amberveldt' }, breakfast_edge: { foot: round(3.9, 8.8), trod: 6, looks: 1.6, of: 'amberveldt' }, grass_packet: { foot: box(2.4, 5.8, 12.8), trod: 7, of: 'amberveldt' }, lying_lion: { foot: box(5.8, 5.6, 9.6), how: 'along', trod: 8, of: 'amberveldt' },
  burnt_yurt: { foot: round(4.2, 7.2), trod: 6, of: 'amberveldt' }, guest_cage: { foot: round(4.6, 9.5), trod: 6, of: 'amberveldt' }, mounting_block: { foot: box(2.7, 4, 8.6), trod: 5, of: 'amberveldt' }, shut_door: { foot: box(2.9, 1.1, 10.4), trod: 4, of: 'amberveldt' }, licked_salt: { foot: box(3.4, 1.9, 10.4), trod: 6, of: 'amberveldt' }, moving_wagon: { foot: box(2.2, 5, 9), trod: 6, of: 'amberveldt' },
  great_horns: { foot: round(3.6, 19), trod: 7, of: 'amberveldt' }, edge_watch: { foot: box(2, 2.7, 9.9), trod: 5, of: 'amberveldt' }, out_of_tune: { foot: round(1.9, 14.6), trod: 5, of: 'amberveldt' }, first_cup: { foot: box(2.8, 2.3, 7.9), trod: 5, of: 'amberveldt' }, nearly_wings: { foot: gate(3.9, 5, 1.7, 9.4), trod: 6, of: 'amberveldt' }, old_halter: { foot: round(1.9, 11.4), trod: 5, of: 'amberveldt' }, blanket_wall: { foot: box(5.1, 1.2, 8.1), trod: 6, of: 'amberveldt' },
  // Jadewater
  bandstand: { foot: round(4, 9.4), trod: 6, of: 'jadewater' }, landing_stair: { foot: box(4.6, 5.8, 9), trod: 7, of: 'jadewater' }, tiptoe_tree: { foot: round(3.2, 15), trod: 5, of: 'jadewater' }, punctual_bow: { foot: box(3.1, 3.4, 13), trod: 6, of: 'jadewater' }, family_row: { foot: box(4.7, 1.6, 9.4), trod: 5, of: 'jadewater' }, palm_drum: { foot: round(5, 10), trod: 7, of: 'jadewater' }, moss_chair: { foot: box(3.6, 2.9, 8), trod: 6, of: 'jadewater' }, paper_boat: { foot: box(2, 4.6, 7.6), trod: 5, of: 'jadewater' },
  swept_mouth: { foot: round(4.7, 10), trod: 7, of: 'jadewater' }, resting_lamps: { foot: round(2.6, 13.2), trod: 5, of: 'jadewater' }, river_sieve: { foot: box(4.4, 5.6, 9.2), trod: 7, of: 'jadewater' }, leaning_house: { foot: box(4.2, 4, 25), trod: 8, of: 'jadewater' }, umbrella_tree: { foot: round(1.2, 13.4), trod: 5, of: 'jadewater' }, cast_mould: { foot: box(4.4, 3.4, 9.4), trod: 6, of: 'jadewater' }, attic_floor: { foot: box(7, 4.8, 9.4), trod: 8, of: 'jadewater' }, last_wet_stone: { foot: box(2.4, 1.6, 10.4), trod: 5, of: 'jadewater' },
  // The Sunscar
  rain_funnel: { foot: round(4.9, 9.2), trod: 6, of: 'sunscar' }, cloth_thorn: { foot: round(1, 9.6), trod: 5, of: 'sunscar' }, colossus_feet: { foot: box(7, 7.4, 24.6), trod: 10, of: 'sunscar' }, noon_oven: { foot: round(4.8, 10.4), trod: 7, of: 'sunscar' }, sealed_wheel: { foot: box(2.6, 5.4, 11.2), trod: 6, of: 'sunscar' }, salt_anchor: { foot: box(4.2, 1.9, 10), trod: 5, looks: 5.4, of: 'sunscar' }, mirror_face: { foot: round(0.9, 11.6), trod: 5, of: 'sunscar' }, glass_tree: { foot: round(1.2, 9.4), trod: 5, of: 'sunscar' },
  threaded_rock: { foot: box(5.4, 2.8, 14.4), trod: 7, of: 'sunscar' }, seventh_door: { foot: box(7, 3.2, 14), trod: 7, looks: 3.2, of: 'sunscar' }, locked_well: { foot: box(4.2, 3.6, 7), trod: 6, of: 'sunscar' }, sheeted_frog: { foot: round(5, 7), how: 'along', trod: 7, of: 'sunscar' }, chin_king: { foot: round(4.4, 7.6), how: 'along', trod: 7, of: 'sunscar' }, broken_stair: { foot: box(3.4, 6.3, 13.2), trod: 7, of: 'sunscar' }, kings_table: { foot: box(8.4, 2.4, 9), trod: 6, of: 'sunscar' },
  // Frostmere
  quilted_hall: { foot: box(5.8, 3.2, 11.4), trod: 7, looks: 3.4, of: 'frostmere' }, ice_seat: { foot: box(3.2, 2.9, 7.4), trod: 5, of: 'frostmere' }, roped_house: { foot: box(2.8, 3.2, 8.2), trod: 6, of: 'frostmere' }, water_post: { foot: round(0.9, 10.5), trod: 5, looks: 1.8, of: 'frostmere' }, last_ceiling: { foot: round(1.8, 9.2), trod: 6, of: 'frostmere' }, standing_mammoth: { foot: box(2.4, 5, 9), trod: 7, of: 'frostmere' }, last_blue: { foot: box(8.2, 5.6, 32), trod: 10, looks: 7, of: 'frostmere' }, wood_hut: { foot: box(4.4, 1.9, 8), trod: 6, of: 'frostmere' },
  door_sledge: { foot: box(2.2, 7, 7.2), trod: 7, of: 'frostmere' }, stave_church: { foot: box(4, 5.2, 17.4), trod: 8, of: 'frostmere' }, hand_stone: { foot: box(2.8, 1.5, 8.4), trod: 5, of: 'frostmere' }, giant_shelves: { foot: box(5.9, 1.9, 12.8), trod: 7, of: 'frostmere' }, tusk_pair: { foot: gate(2.2, 4, 0.8, 9.6), trod: 5, of: 'frostmere' }, newel_post: { foot: box(2, 2, 12.7), trod: 6, of: 'frostmere' }, giant_ladle: { foot: box(4.6, 3.4, 10.6), trod: 6, of: 'frostmere' },
  // The Pale Waste
  glass_ridge: { foot: box(6, 3.1, 7.6), trod: 6, of: 'palewaste' }, warm_chimney: { foot: box(1.3, 1.2, 7.8), trod: 5, of: 'palewaste' }, coach_hook: { foot: box(3, 3.2, 8.8), trod: 6, of: 'palewaste' }, gate_tower: { foot: round(3.4, 15), trod: 6, of: 'palewaste' }, shaft_derrick: { foot: box(2.5, 2.5, 13), trod: 6, of: 'palewaste' }, family_door: { foot: box(6, 2.4, 12), trod: 7, of: 'palewaste' },
  candle_dormer: { foot: box(5.1, 4.2, 9), trod: 6, of: 'palewaste' }, half_house: { foot: box(3.2, 2.7, 10), trod: 6, of: 'palewaste' }, wrapped_bell: { foot: box(3.2, 2, 9.2), trod: 6, of: 'palewaste' }, year_wall: { foot: box(7.3, 3.2, 14), trod: 8, of: 'palewaste' }, court_spire: { foot: round(3.7, 34), trod: 8, of: 'palewaste' }, homeward: { foot: box(2.9, 7.4, 16.4), trod: 8, of: 'palewaste' },
  leaning_graves: { foot: box(3.4, 1, 7), trod: 5, of: 'palewaste' }, chair_tower: { foot: round(3.1, 12.4), trod: 6, of: 'palewaste' }, ladys_coach: { foot: box(3.4, 2.3, 6.2), trod: 5, of: 'palewaste' }, nutcracker: { foot: box(2.4, 2.3, 11.4), trod: 5, of: 'palewaste' },
  // Gloamwood
  unlit_tree: { foot: round(9, 42), how: 'grown', trod: 12, of: 'gloamwood' }, boring_bar: { foot: box(1.35, 4.3, 2.2), trod: 4, small: true, of: 'gloamwood' },
  noon_dial: { foot: box(2.4, 2.9, 8), trod: 6, of: 'gloamwood' }, post_forty: { foot: round(1.25, 13), trod: 5, of: 'gloamwood' }, last_number: { foot: box(2.6, 2.5, 15), trod: 6, looks: 2.4, of: 'gloamwood' }, burnt_stove: { foot: box(2.3, 1.6, 12), trod: 6, of: 'gloamwood' }, stone_mourner: { foot: box(1.3, 1.2, 6.9), trod: 4, of: 'gloamwood' }, black_marquee: { foot: box(5.5, 4.3, 9.6), trod: 7, of: 'gloamwood' },
  blind_front: { foot: box(6.6, 1.6, 17.6), trod: 8, of: 'gloamwood' }, crutched_fir: { foot: round(1.4, 25), trod: 7, of: 'gloamwood' }, yew_vigil: { foot: box(5.2, 2.1, 6.4), trod: 6, of: 'gloamwood' }, lamp_net: { foot: box(2.3, 2.9, 11.2), trod: 6, of: 'gloamwood' }, great_knot: { foot: round(1.9, 4.6), trod: 6, of: 'gloamwood' }, lantern_heap: { foot: round(5.5, 11), trod: 8, of: 'gloamwood' },
  noon_willow: { foot: round(1.1, 11), trod: 6, of: 'gloamwood' }, curtain_front: { foot: box(7.3, 2.7, 14), trod: 8, of: 'gloamwood' }, vat_hoist: { foot: box(3.2, 3.2, 19.6), trod: 7, of: 'gloamwood' }, rent_door: { foot: box(4.6, 3.1, 9.6), trod: 7, of: 'gloamwood' },
} as const satisfies Readonly<Record<string, WonderKind>>;
export type WonderStructureKind = keyof typeof WONDER_KINDS;
export const WONDER_NAMES = Object.keys(WONDER_KINDS) as WonderStructureKind[];
const from = <T>(pick: (k: WonderKind) => T): Record<WonderStructureKind, T> => Object.fromEntries(WONDER_NAMES.map((n) => [n, pick(WONDER_KINDS[n])])) as Record<WonderStructureKind, T>;
export const WONDER_FOOTPRINTS: Readonly<Record<WonderStructureKind, Footprint>> = from((k) => k.foot);
export const WONDER_STANDS: Readonly<Record<WonderStructureKind, 'level' | 'grown' | 'lies' | 'along'>> = from((k) => k.how ?? 'level');
