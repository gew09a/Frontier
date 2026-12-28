/** What stands in the valley of Saint Orla and nowhere else: how much of it one bumps into (see dungeons/fixtures.ts). */
export const ABBEY_SOLID: Readonly<Record<string, { r?: number; hx?: number; hz?: number; h: number } | null>> = {
  // Six houses, by the ground they stand on.
  abbey_house_a: { hx: 4.1, hz: 2.8, h: 9 }, abbey_house_b: { hx: 3.1, hz: 2.7, h: 11 }, abbey_house_c: { hx: 2.5, hz: 3.05, h: 13 }, abbey_house_d: { hx: 3.9, hz: 3.2, h: 9 }, abbey_house_e: { hx: 3.1, hz: 3.4, h: 13 }, abbey_house_f: { hx: 4.1, hz: 2.6, h: 13 },
  abbey_drywall: null, abbey_vines: null, abbey_press: { hx: 6.6, hz: 3.4, h: 8 }, abbey_crane: { hx: 3.4, hz: 3.4, h: 12 }, abbey_cross: { r: 0.6, h: 4 }, abbey_boat: { hx: 1, hz: 2.9, h: 0.9 }, abbey_barrow: { hx: 0.5, hz: 1.2, h: 0.8 },
  abbey_lamp: { r: 0.22, h: 3.4 }, abbey_pages: null, abbey_orla: null, abbey_hands: { r: 1.5, h: 4 }, abbey_halt: { hx: 1.9, hz: 1.5, h: 5 }, abbey_lead: { hx: 0.9, hz: 0.6, h: 0.9 }, abbey_shroud: null,
  // The piers of the church are drawn with it; here is only what one bumps into.
  abbey_sewing: { hx: 3.3, hz: 0.9, h: 1 }, abbey_board: { hx: 0.4, hz: 1.5, h: 1 }, abbey_ready: { hx: 1.2, hz: 1.1, h: 0.8 }, abbey_booth: { hx: 1.6, hz: 1, h: 2.6 }, abbey_sheets: null, abbey_boots: null, abbey_worklamp: null, abbey_bowl: null, abbey_hats: null, abbey_washing: null, abbey_pier: { r: 1.5, h: 12 }, abbey_pier_great: { r: 2.1, h: 14 }, abbey_bed: { hx: 0.55, hz: 1.2, h: 0.6 }, abbey_pillar: { r: 1.5, h: 9 },
};
