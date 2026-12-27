import { MILL_SOLID } from './sunken_mill/fixtures.ts';
import { GALE_SOLID } from './stormglass_light/fixtures.ts';

/** Furniture of dungeons: how much of it one bumps into. Null: only to look at. From 1.6 m on it also blocks sight. */
export const SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  pillar: { r: 0.72, h: 9 }, column: { r: 0.42, h: 5 }, low_pillar: { r: 0.8, h: 4 }, stump: { r: 0.75, h: 1.1 }, arcade_pier: { r: 0.55, h: 5 },
  table: { hx: 2.6, hz: 0.55, h: 0.9 }, bench: null, desk: { hx: 0.85, hz: 0.6, h: 1.25 }, bookcase: { hx: 2.1, hz: 0.42, h: 3.4 }, shelf_low: { hx: 1.6, hz: 0.4, h: 1.2 }, lectern: { r: 0.4, h: 1.3 },
  pew: { hx: 1.9, hz: 0.36, h: 0.95 }, stall: { hx: 1.8, hz: 0.5, h: 1.5 }, altar: { hx: 1.7, hz: 0.7, h: 1.2 }, font: { r: 0.8, h: 1.1 }, well: { r: 1.25, h: 1.05 }, statue: { r: 0.7, h: 3.2 }, statue_broken: { r: 0.7, h: 1.4 },
  tomb: { hx: 0.75, hz: 1.35, h: 1.15 }, sarcophagus: { hx: 0.85, hz: 1.5, h: 1.2 }, bone_wall: { hx: 1.6, hz: 0.4, h: 2.6 }, bone_heap: { r: 0.8, h: 0.7 },
  barrel: { r: 0.45, h: 1.1 }, barrel_rack: { hx: 1.9, hz: 0.75, h: 2.3 }, tun: { hx: 1.15, hz: 1.5, h: 2.5 }, crate: { hx: 0.5, hz: 0.5, h: 0.95 }, hearth: { hx: 1.7, hz: 0.5, h: 3 },
  rubble: { r: 1.1, h: 0.9 }, rubble_big: { r: 1.8, h: 1.9 }, beam: null, bell: { r: 2.3, h: 4.2 }, bell_frame: null, sluice: { hx: 0.9, hz: 0.5, h: 2.2 }, plinth: null, rail: { hx: 1, hz: 0.14, h: 1.05 }, balustrade: { hx: 1.5, hz: 0.2, h: 1.05 },
  // Of a society: what it eats at, hangs its coats on, and keeps what it has put out on.
  supper_table: { hx: 1.7, hz: 0.8, h: 0.9 }, fine_chair: null, coat_rail: { hx: 1.2, hz: 0.35, h: 1.9 }, counter: { hx: 2.4, hz: 0.5, h: 1.15 }, hook_board: null, carpet: null, umbrella_stand: null, wine_rack: { hx: 1, hz: 0.4, h: 1.7 }, portrait: null, lamp_rack: { hx: 2.2, hz: 0.45, h: 3 }, dead_lamps: null, work_lamp: { r: 0.35, h: 2.2 }, panelling: null, round_table: { r: 1.9, h: 0.9 }, high_chair: { r: 0.5, h: 1.9 },
  // Inside a tree: what the Company has brought, and what was there.
  rib: { r: 0.62, h: 9 }, amber: { r: 0.95, h: 2.3 }, amber_dull: { r: 0.9, h: 1.7 }, amber_vein: null, main_tap: null, hose: null, pump: { hx: 1.1, hz: 0.8, h: 2.4 }, tub: { r: 0.75, h: 0.9 }, bunk: { hx: 1.1, hz: 0.55, h: 1.9 }, notice: null, coats: null, saw: null, chips: { r: 0.9, h: 0.6 },
  // Of a pit: what holds the roof up, what is waiting to be tipped, and what has nested in it since.
  pit_set: null, pit_prop: { r: 0.4, h: 10 }, rails: null, mine_tub: { hx: 0.72, hz: 1, h: 1.35 }, tally_hooks: null, lamp_shelf: { hx: 1.5, hz: 0.35, h: 2 }, pit_lamp: null, winch: { hx: 1.5, hz: 1.1, h: 2.2 }, sheave: null, spoil_heap: { r: 1.5, h: 1.5 }, prop_stack: { hx: 1.9, hz: 0.75, h: 1.4 }, tool_rack: null, crib_kettle: null, pit_pipe: null,
  great_cage: null, roost: null, feathers: null, tarp_roll: null, helmet_nest: null, snow_drift: null, wind_pole: { r: 0.2, h: 4 }, crag: { r: 1.5, h: 4.5 }, vent_mouth: null, chalk_marks: null, cave_mouth: null,
  stirrer: { r: 0.25, h: 4 }, fungus: null, borings: null, knothole: null, dust: null, twigs: null, socket: null,
  candles: null, candle_stand: null, brazier: { r: 0.4, h: 1.1 }, torch: null, lamp: null, chandelier: null, chains: null, bones: null, skull: null, book_pile: null, pages: null, rug: null, banner: null, window: null, rose_window: null, moss: null, roots: null, reeds: null, cobweb: null, puddle: null, ray: null, drip: null, plate: null, net: null, boat: { hx: 0.75, hz: 1.9, h: 0.7 }, ivy: null, tree_dead: { r: 0.35, h: 5 }, sign: null, stain: null, rope: null, niche: null, crucible: null,
  ...MILL_SOLID,
  ...GALE_SOLID,
};
export function solidOf(kind: string): { r?: number; hx?: number; hz?: number; h: number } | null {
  if (!Object.hasOwn(SOLID, kind)) throw new Error(`unknown piece of furniture ${kind}`);
  return SOLID[kind]!;
}
