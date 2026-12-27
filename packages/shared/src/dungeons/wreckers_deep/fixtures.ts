/** Furniture that only the harbour has: how much of it one bumps into (see ../fixtures.ts). */
export const WRECK_SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  wreck_mast: { r: 0.55, h: 9 }, wreck_gun: { hx: 0.55, hz: 1.05, h: 1.05 }, wreck_capstan: { r: 0.95, h: 1.4 }, wreck_ribs: { hx: 2.2, hz: 0.4, h: 3.6 }, wreck_lady: { r: 0.6, h: 2.9 }, wreck_anchor: null, wreck_wheel: null,
  wreck_blankets: null, wreck_shrouds: null, wreck_plate: null, wreck_grating: null, wreck_pot: { r: 0.75, h: 1.2 },
};
