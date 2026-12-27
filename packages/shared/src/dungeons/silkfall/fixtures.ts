/** Furniture that only the infirmary has: how much of it one bumps into (see ../fixtures.ts). */
export const SILK_SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  silk_tree: { r: 0.62, h: 7 }, silk_bed: { hx: 0.6, hz: 1.1, h: 0.75 }, silk_press: { hx: 1.6, hz: 0.55, h: 2.6 }, silk_table: { hx: 0.8, hz: 1.5, h: 1 }, silk_spool: { r: 0.8, h: 1.5 },
  silk_patient: null, silk_sheet: null, silk_threads: null, silk_folded: null, silk_hem: null,
};
