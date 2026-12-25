import type { Footprint } from '../frontier/layout.ts';

/** What stands in gardens, yards and streets, and nowhere else: small things, all of them drawn from one box of models. */
export type TownStructureKind =
  | 'garden_gate' | 'rose_arch' | 'veg_bed' | 'bean_row' | 'flower_border' | 'hen_house' | 'shed' | 'compost' | 'wash_line' | 'rain_barrel' | 'hand_cart' | 'planter_box' | 'bollard' | 'pump' | 'trough' | 'produce' | 'dovecote' | 'pig_sty' | 'chop_block'
  | 'street_sign' | 'stone_bench' | 'cold_frame' | 'fruit_wall' | 'tool_rack' | 'anvil_block' | 'grind_stone' | 'sack_heap' | 'gate_post' | 'terrace_step' | 'garden_bush'
  // What a village has: its green, its yards, its corn.
  | 'corn' | 'herb_patch' | 'market_cross' | 'stocks' | 'bread_oven' | 'ale_pole' | 'dung_heap' | 'wattle' | 'pond'
  // Houses as people built them who paid for the width of the front, and roofs for cattle and corn.
  | 'gable_house' | 'byre' | 'tithe_barn' | 'tolbooth'
  // And where even the air over the street is let: houses of three and four storeys, and rooms that go from one side of a lane to the other.
  | 'high_house' | 'lane_arch' | 'corner_front' | 'outer_stair'
  // By what one tells from afar how much a place has become (town/landmarks.ts).
  | 'town_hall' | 'minster' | 'great_tower' | 'great_gate' | 'merchant_house';
export const TOWN_FOOTPRINTS: Readonly<Record<TownStructureKind, Footprint>> = {
  garden_gate: { k: 'gate', open: 0.62, hx: 0.82, hz: 0.12, h: 1.2 }, rose_arch: { k: 'gate', open: 0.72, hx: 0.95, hz: 0.3, h: 2.5 }, veg_bed: { k: 'none' }, bean_row: { k: 'box', hx: 1.6, hz: 0.28, h: 1.9 }, flower_border: { k: 'none' },
  hen_house: { k: 'box', hx: 0.95, hz: 0.75, h: 1.6 }, shed: { k: 'box', hx: 1.35, hz: 1.05, h: 2.6 }, compost: { k: 'box', hx: 1, hz: 0.55, h: 0.9 }, wash_line: { k: 'none' }, rain_barrel: { k: 'circle', r: 0.4, h: 1 }, hand_cart: { k: 'box', hx: 0.55, hz: 0.95, h: 0.9 },
  planter_box: { k: 'box', hx: 0.7, hz: 0.28, h: 0.6 }, bollard: { k: 'circle', r: 0.17, h: 0.9 }, pump: { k: 'circle', r: 0.45, h: 1.4 }, trough: { k: 'box', hx: 1.1, hz: 0.4, h: 0.7 }, produce: { k: 'box', hx: 1.15, hz: 0.5, h: 0.9 }, dovecote: { k: 'circle', r: 0.25, h: 4 }, pig_sty: { k: 'box', hx: 1.6, hz: 1.3, h: 1.4 }, chop_block: { k: 'circle', r: 0.4, h: 0.6 },
  street_sign: { k: 'circle', r: 0.12, h: 2.7 }, stone_bench: { k: 'box', hx: 0.95, hz: 0.28, h: 0.5 }, cold_frame: { k: 'box', hx: 1, hz: 0.6, h: 0.5 }, fruit_wall: { k: 'box', hx: 1.6, hz: 0.14, h: 1.9 }, tool_rack: { k: 'box', hx: 0.9, hz: 0.25, h: 1.6 }, anvil_block: { k: 'circle', r: 0.42, h: 1 }, grind_stone: { k: 'box', hx: 0.5, hz: 0.4, h: 1 }, sack_heap: { k: 'circle', r: 0.75, h: 0.8 },
  gate_post: { k: 'box', hx: 0.3, hz: 0.3, h: 1.5 }, terrace_step: { k: 'none' }, garden_bush: { k: 'none' },
  corn: { k: 'none' }, herb_patch: { k: 'none' }, market_cross: { k: 'circle', r: 1.85, h: 5 }, stocks: { k: 'box', hx: 1.15, hz: 0.45, h: 1.2 }, bread_oven: { k: 'box', hx: 1.4, hz: 1.35, h: 2.9 }, ale_pole: { k: 'circle', r: 0.12, h: 3.6 }, dung_heap: { k: 'circle', r: 1.2, h: 0.8 }, wattle: { k: 'box', hx: 1.5, hz: 0.08, h: 1.15 }, pond: { k: 'none' },
  town_hall: { k: 'gate', open: 3.45, hx: 4.2, hz: 2.8, h: 23 }, minster: { k: 'box', hx: 5.4, hz: 9.7, h: 32 }, great_tower: { k: 'box', hx: 3.6, hz: 3.6, h: 28 }, great_gate: { k: 'gate', open: 3, hx: 6.2, hz: 2.4, h: 19 }, merchant_house: { k: 'box', hx: 2.4, hz: 4.3, h: 18 },
  gable_house: { k: 'box', hx: 2.4, hz: 4.3, h: 9 }, byre: { k: 'box', hx: 3.1, hz: 2, h: 4.4 }, tithe_barn: { k: 'box', hx: 7, hz: 3.9, h: 8 }, tolbooth: { k: 'gate', open: 3.45, hx: 4.2, hz: 2.8, h: 10 }, high_house: { k: 'box', hx: 2.4, hz: 4.3, h: 13 }, corner_front: { k: 'none' }, outer_stair: { k: 'box', hx: 2.1, hz: 0.55, h: 3.2 }, lane_arch: { k: 'gate', open: 1.9, hx: 2.12, hz: 1.5, h: 8 },
};
/** Half the width and depth of what one can step over, for whoever has to find room for it. */
export const LOW: Readonly<Partial<Record<string, readonly [number, number]>>> = { veg_bed: [1.8, 0.65], flower_border: [1.2, 0.38], wash_line: [1.9, 0.3], garden: [2.65, 1.55], flower_bed: [1.15, 1.15], terrace_step: [0.8, 0.5], field: [5.5, 4.5], alley_arch: [1.2, 0.3], garden_bush: [0.7, 0.7], corn: [1.95, 1.2], herb_patch: [1.25, 0.8], pond: [5, 4.2], rowboat: [1, 2.2], dock: [1.4, 5] };
