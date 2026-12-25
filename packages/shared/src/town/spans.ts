import type { StructureKind } from '../frontier/layout.ts';
import { reachOf } from '../sense/clear.ts';

/**
 * How far the models of a town really go, eaves, handles and twigs included: left, right, behind and before. What one bumps into (kinds.ts) is
 * smaller, and whoever only looks at that puts a byre into the neighbour's thatch. Measured from the models; sense/reach.ts has the same
 * for everything that is older than the towns.
 */
export const TOWN_SPANS: Readonly<Partial<Record<StructureKind, readonly [number, number, number, number]>>> = {
  garden_gate: [-0.84, 0.84, -1.07, 0.1], rose_arch: [-1.41, 1.47, -0.71, 0.7], veg_bed: [-1.83, 1.83, -0.69, 0.73], bean_row: [-2.13, 2.06, -0.74, 0.72],
  flower_border: [-1.37, 1.37, -0.52, 0.55], hen_house: [-0.93, 0.93, -0.7, 1.53], shed: [-1.37, 1.37, -1.09, 1.76], compost: [-0.98, 0.98, -0.52, 0.52],
  wash_line: [-1.85, 1.85, -0.31, 0.31], rain_barrel: [-0.37, 0.37, -0.37, 0.36], hand_cart: [-0.44, 0.44, -1.1, 1.51], planter_box: [-0.79, 0.82, -0.29, 0.36],
  bollard: [-0.17, 0.17, -0.17, 0.17], pump: [-0.4, 0.64, -0.2, 0.75], trough: [-1.1, 1.1, -0.45, 0.45], produce: [-1.1, 1.1, -0.45, 0.45],
  dovecote: [-0.66, 0.66, -0.67, 0.65], pig_sty: [-1.77, 1.79, -1.4, 1.34], chop_block: [-0.67, 0.76, -0.36, 0.78], street_sign: [-0.18, 1.09, -0.18, 0.95],
  stone_bench: [-0.93, 0.93, -0.25, 0.25], cold_frame: [-1.03, 1.03, -0.82, 0.61], fruit_wall: [-1.97, 1.94, -0.54, 0.54], tool_rack: [-0.9, 0.9, -0.05, 0.2],
  anvil_block: [-0.63, 0.62, -0.33, 0.32], grind_stone: [-0.3, 0.44, -0.37, 0.37], sack_heap: [-0.64, 0.58, -0.42, 0.71], gate_post: [-0.34, 0.34, -0.34, 0.34],
  terrace_step: [-0.8, 0.8, -0.52, 0.18], garden_bush: [-1.66, 1.49, -1.67, 1.43], corn: [-2.37, 2.29, -1.48, 1.44], herb_patch: [-1.22, 1.23, -0.77, 0.77],
  market_cross: [-1.74, 1.74, -1.74, 1.72], stocks: [-1.11, 1.11, -0.92, 0.09], bread_oven: [-1.64, 1.64, -1.58, 1.58], ale_pole: [-0.15, 1.63, -0.41, 0.39],
  dung_heap: [-1.41, 1.59, -1.2, 1.2], wattle: [-1.54, 1.55, -0.11, 0.11], gable_house: [-2.9, 2.9, -5.05, 5.05], byre: [-3.36, 3.36, -2.82, 2.83],
  tithe_barn: [-7.36, 7.36, -4.43, 5.26], tolbooth: [-4.74, 4.74, -3.47, 3.47], high_house: [-2.73, 2.73, -4.76, 6.15], lane_arch: [-2.32, 2.32, -1.89, 1.89],
  hedge: [-2.18, 2.21, -0.74, 0.73], haystack: [-1.77, 1.64, -1.59, 1.66], cart: [-0.99, 0.99, -1.79, 1.93], bench: [-0.9, 0.9, -0.21, 0.21],
};
export const spanOf = (kind: StructureKind): readonly [number, number, number, number] => TOWN_SPANS[kind] ?? reachOf(kind);
/** Metres from the trunk to the last twig, for a tree of its own size. */
export const CROWNS: Readonly<Record<string, number>> = { appletree: 4.8, rowan: 4.4, fieldelm: 11.0, chestnut: 14.5 };
