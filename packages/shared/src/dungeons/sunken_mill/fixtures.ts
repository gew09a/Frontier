/** Furniture that only the mill has: how much of it one bumps into (see ../fixtures.ts). */
export const MILL_SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  mill_post: { hx: 0.42, hz: 0.42, h: 7 }, sack_heap: { r: 1.15, h: 1.1 }, flour_bin: { hx: 1.7, hz: 0.8, h: 1.7 }, bolter: { hx: 2.4, hz: 0.95, h: 2.1 }, hopper: { hx: 1.5, hz: 1.2, h: 3 },
  scale_pan: null, scale_beam: null, hoist: null, flour_drift: null, water_wheel: null, millstone: null, stone_spindle: null,
};
