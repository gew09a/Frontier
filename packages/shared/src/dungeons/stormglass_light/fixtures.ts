/** Furniture that only the light has: how much of it one bumps into (see ../fixtures.ts). */
export const GALE_SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  gale_rack: { hx: 1.9, hz: 0.45, h: 3.1 }, gale_jar: { r: 0.62, h: 1.7 }, gale_lens: { r: 1.5, h: 5.4 }, gale_dinners: null, gale_window: null, gale_shards: null, gale_line: null, gale_hats: null,
};
