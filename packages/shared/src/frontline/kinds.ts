import type { Footprint } from '../frontier/layout.ts';

/**
 * What only stands in the second world. Everything else there is built from what the old one has (layouts/).
 * `front_wagon`: four wheels, shafts towards +z; its look says what is on it: 0 nothing, 1 half, 2 all of it, under a sheet.
 * `front_portal`: what holds the portal open, and what came through with it; the wound itself draws itself (client render/frontline/portal.ts).
 * `front_drum`: a round of cut stone, as wide at the top as at the foot and level up there: what one jumps up by to an old cache (incidents/hoard.ts).
 * `vhar_…`: what the natives build (client render/frontline/nativeKit.ts). The wall, gate, tower and seat of a town stand on the ground of obsidian_wall, _gate, _tower and dark_keep,
 * the furnace on that of lava_forge. A fence and a hide in its frame are lower than the eye: one shoots over them.
 * `vhar_loft`, `_row`, `_great`: three storeys, a row of three dwellings, the hall of a clan: what a town is full of (layouts/rows.ts). `vhar_stakes`: ditch and stakes before a wall.
 * `vhar_wargate`, `_high`, `_great`: what their singers raise behind our lines (incidents/gate.ts), by how long nobody has come; one walks through the middle.
 * `old_…`: what they have had for generations, dressed stone and iron (client oldKit.ts): towns, gates of the land, passes, bridges. A length of wall stands on the ground of
 * vhar_wall and lines up with it; `_tower` where a wall turns or ends, `_watchtower` alone over a pass, `_shut_gate` the same gatehouse with its bars down: nobody walks through that
 * one. `_bridgehead`: the river is behind it. `field_…`: what they have thrown up in weeks because we came, raw timber and wet earth (client fieldKit.ts): `_half_palisade` is the end
 * of one still being built; over that, the stakes, the barricade and the cart one shoots. Outside is +z for all of them. The two sets are never mixed in one piece.
 * What says whose land it is (client empireKit.ts, templeKit.ts; where it stands: layouts/reign.ts). It comes on top of both sets and belongs to neither: `vhar_banner`, `_hanging` (on a
 * wall: it stands where the length of wall stands, and hangs before it), `_torch`, `_mask` (leans to +z), `_shackles`, `_streamers` (a line one walks under), `_cages`, `_tusk`, `_altar`
 * (one stone), `_spikes`, `_drum`, `_tusk_gate` and `_great_tusk_gate`, `_firetower`. `_pyre` and `_temple` are stepped, and one walks up to the fire (stepped.ts); `_cold`: ours, the
 * fire out. `_burnt_banner`: what is left of a pole.
 */
export type ReignStructureKind = 'vhar_banner' | 'vhar_burnt_banner' | 'vhar_hanging' | 'vhar_torch' | 'vhar_mask' | 'vhar_shackles' | 'vhar_streamers' | 'vhar_cages' | 'vhar_tusk' | 'vhar_altar' | 'vhar_spikes' | 'vhar_drum' | 'vhar_tusk_gate' | 'vhar_great_tusk_gate' | 'vhar_firetower' | 'vhar_pyre' | 'vhar_pyre_cold' | 'vhar_temple' | 'vhar_temple_cold';
export type OldStructureKind = 'old_wall' | 'old_tower' | 'old_watchtower' | 'old_gate' | 'old_shut_gate' | 'old_bridgehead';
export type FieldStructureKind = 'field_palisade' | 'field_half_palisade' | 'field_gate' | 'field_lookout' | 'field_stakes' | 'field_barricade' | 'field_cart' | 'field_stumps';
export type NativeStructureKind = 'vhar_hall' | 'vhar_mast' | 'vhar_post' | 'vhar_fence' | 'vhar_hide' | 'vhar_furnace' | 'vhar_wall' | 'vhar_gate' | 'vhar_tower' | 'vhar_seat' | 'vhar_loft' | 'vhar_row' | 'vhar_great' | 'vhar_stakes' | 'vhar_wargate' | 'vhar_wargate_high' | 'vhar_wargate_great';
/**
 * `ours_…`: our own line (outposts/ours/works.ts, client oursKit.ts), outside is +z. `_bank` earth with its ditch, `_baskets` wicker full of earth, `_wagon` on its side, `_abatis` felled trees
 * with their branches towards them, `_pale` a few logs, `_sacks`, `_stores` crates and barrels, `_spikes` a beam full of stakes, `_deck` a platform one stands on, `_tower` the same two storeys up, `_gate` with its bar up,
 * `_tent`, `_banner`, `_litters` where the wounded lie, `_forge` and `_kitchen` as an army has them with it. All but the logs and the platform one shoots over.
 */
export type OurStructureKind = 'ours_bank' | 'ours_baskets' | 'ours_wagon' | 'ours_abatis' | 'ours_pale' | 'ours_sacks' | 'ours_stores' | 'ours_spikes' | 'ours_deck' | 'ours_tower' | 'ours_gate' | 'ours_tent' | 'ours_banner' | 'ours_litters' | 'ours_forge' | 'ours_kitchen';
/**
 * `refuge_…`: what a people in flight puts up round the portal (layouts/refuge.ts, client refugeKit.ts, refugeHouse.ts); the front is +z. `_tent`, `_half_tent` one end up and its ropes in
 * somebody's hands, `_house_1` to `_4` the same house four times, from sills to a roof, `_wall` its first yards, `_saw`, `_kitchen`, `_saved` what somebody has carried here, `_bell`,
 * `_names` where one looks for one's own, `_pen`.
 */
export type RefugeStructureKind = 'refuge_tent' | 'refuge_half_tent' | 'refuge_house_1' | 'refuge_house_2' | 'refuge_house_3' | 'refuge_house_4' | 'refuge_wall' | 'refuge_saw' | 'refuge_kitchen' | 'refuge_saved' | 'refuge_bell' | 'refuge_names' | 'refuge_pen';
export type FrontStructureKind = OurStructureKind | RefugeStructureKind | 'front_wagon' | 'front_portal' | 'front_drum' | NativeStructureKind | ReignStructureKind | OldStructureKind | FieldStructureKind;
export const FRONT_FOOTPRINTS: Readonly<Record<FrontStructureKind, Footprint>> = { front_wagon: { k: 'box', hx: 1.2, hz: 2.3, h: 1.5 }, front_portal: { k: 'gate', open: 4.3, hx: 7.6, hz: 1.5, h: 9 }, front_drum: { k: 'circle', r: 1.35, h: 1.8 },
  vhar_hall: { k: 'box', hx: 3.5, hz: 5, h: 6.2 }, vhar_mast: { k: 'circle', r: 0.6, h: 1.5 }, vhar_post: { k: 'circle', r: 0.3, h: 1.5 }, vhar_fence: { k: 'box', hx: 2, hz: 0.16, h: 1.4 }, vhar_hide: { k: 'box', hx: 1.5, hz: 0.25, h: 1.5 }, vhar_furnace: { k: 'box', hx: 3.6, hz: 3, h: 5 },
  vhar_wall: { k: 'box', hx: 2.5, hz: 1, h: 5 }, vhar_gate: { k: 'gate', open: 3.4, hx: 5.4, hz: 1.7, h: 10 }, vhar_tower: { k: 'circle', r: 2.4, h: 12 }, vhar_seat: { k: 'box', hx: 6.5, hz: 6, h: 18 },
  vhar_loft: { k: 'box', hx: 3.45, hz: 3.2, h: 12 }, vhar_row: { k: 'box', hx: 4.7, hz: 3.5, h: 8 }, vhar_great: { k: 'box', hx: 5.8, hz: 9.2, h: 14 }, vhar_stakes: { k: 'box', hx: 2.6, hz: 0.9, h: 1.4 },
  vhar_wargate: { k: 'gate', open: 1.9, hx: 4.4, hz: 0.9, h: 6 }, vhar_wargate_high: { k: 'gate', open: 2.5, hx: 6.1, hz: 1.1, h: 9 }, vhar_wargate_great: { k: 'gate', open: 3.2, hx: 8.2, hz: 1.3, h: 12 },
  vhar_banner: { k: 'circle', r: 0.4, h: 1.5 }, vhar_burnt_banner: { k: 'circle', r: 0.4, h: 1.5 }, vhar_hanging: { k: 'none' }, vhar_torch: { k: 'circle', r: 0.2, h: 1.5 }, vhar_mask: { k: 'circle', r: 0.3, h: 1.5 }, vhar_shackles: { k: 'circle', r: 0.35, h: 1.5 }, vhar_streamers: { k: 'gate', open: 5.2, hx: 5.6, hz: 0.2, h: 1.5 },
  vhar_cages: { k: 'box', hx: 3.9, hz: 0.7, h: 1.5 }, vhar_tusk: { k: 'circle', r: 0.6, h: 1.5 }, vhar_altar: { k: 'box', hx: 2.4, hz: 1.5, h: 1.5 }, vhar_spikes: { k: 'box', hx: 2.5, hz: 0.8, h: 3 }, vhar_drum: { k: 'box', hx: 3.3, hz: 2.3, h: 5.5 },
  vhar_tusk_gate: { k: 'gate', open: 3.1, hx: 4.4, hz: 0.7, h: 8 }, vhar_great_tusk_gate: { k: 'gate', open: 4.2, hx: 6.4, hz: 1.2, h: 15 }, vhar_firetower: { k: 'circle', r: 2.3, h: 15 },
  vhar_pyre: { k: 'box', hx: 7.8, hz: 9.9, h: 12 }, vhar_pyre_cold: { k: 'box', hx: 7.8, hz: 9.9, h: 12 }, vhar_temple: { k: 'box', hx: 20.5, hz: 32.8, h: 46 }, vhar_temple_cold: { k: 'box', hx: 20.5, hz: 32.8, h: 46 },
  old_wall: { k: 'box', hx: 2.5, hz: 1.2, h: 5.2 }, old_tower: { k: 'circle', r: 2.7, h: 8 }, old_watchtower: { k: 'circle', r: 2.7, h: 12 }, old_gate: { k: 'gate', open: 3, hx: 6.5, hz: 2.5, h: 9 }, old_shut_gate: { k: 'box', hx: 6.5, hz: 2.5, h: 9 }, old_bridgehead: { k: 'gate', open: 3.3, hx: 5.5, hz: 3, h: 5 },
  field_palisade: { k: 'box', hx: 2.5, hz: 0.7, h: 2.6 }, field_half_palisade: { k: 'box', hx: 2.5, hz: 0.7, h: 1.3 }, field_gate: { k: 'gate', open: 2.5, hx: 4.2, hz: 0.6, h: 4.5 }, field_lookout: { k: 'circle', r: 1.8, h: 6 },
  field_stakes: { k: 'box', hx: 2.6, hz: 0.9, h: 1.2 }, field_barricade: { k: 'box', hx: 2.7, hz: 0.9, h: 1.2 }, field_cart: { k: 'box', hx: 1, hz: 1.6, h: 1.1 }, field_stumps: { k: 'circle', r: 0.5, h: 0.5 },
  ours_bank: { k: 'box', hx: 2.4, hz: 0.9, h: 1.3 }, ours_baskets: { k: 'box', hx: 2.4, hz: 0.7, h: 1.3 }, ours_wagon: { k: 'box', hx: 2.4, hz: 0.9, h: 1.5 }, ours_abatis: { k: 'box', hx: 2.7, hz: 1.1, h: 1.2 }, ours_pale: { k: 'box', hx: 2.4, hz: 0.4, h: 2.2 }, ours_sacks: { k: 'box', hx: 2.4, hz: 0.55, h: 1.2 }, ours_stores: { k: 'box', hx: 2.3, hz: 0.75, h: 1.4 }, ours_spikes: { k: 'box', hx: 2.2, hz: 0.6, h: 1.1 },
  ours_deck: { k: 'box', hx: 2, hz: 1.3, h: 3 }, ours_tower: { k: 'box', hx: 2, hz: 1.3, h: 7 }, ours_gate: { k: 'gate', open: 2.7, hx: 5.1, hz: 0.8, h: 3.4 }, ours_tent: { k: 'box', hx: 1.7, hz: 2.1, h: 2.3 }, ours_banner: { k: 'circle', r: 0.35, h: 1.5 }, ours_litters: { k: 'box', hx: 2.9, hz: 1.6, h: 2.4 }, ours_forge: { k: 'box', hx: 1.7, hz: 1.2, h: 2.4 }, ours_kitchen: { k: 'circle', r: 1.1, h: 1.5 },
  refuge_tent: { k: 'circle', r: 1.7, h: 2.2 }, refuge_half_tent: { k: 'box', hx: 1.6, hz: 1.9, h: 1.5 }, refuge_house_1: { k: 'box', hx: 3, hz: 2.3, h: 1.5 }, refuge_house_2: { k: 'box', hx: 3, hz: 2.3, h: 3.8 }, refuge_house_3: { k: 'box', hx: 3, hz: 2.3, h: 3.8 }, refuge_house_4: { k: 'box', hx: 3, hz: 2.3, h: 3.8 },
  refuge_wall: { k: 'box', hx: 2.5, hz: 0.45, h: 2 }, refuge_saw: { k: 'box', hx: 2, hz: 0.5, h: 1.2 }, refuge_kitchen: { k: 'box', hx: 3.1, hz: 1.75, h: 2.4 }, refuge_saved: { k: 'circle', r: 1.2, h: 1.2 }, refuge_bell: { k: 'box', hx: 1.3, hz: 0.7, h: 1.5 }, refuge_names: { k: 'box', hx: 1.95, hz: 0.3, h: 2.4 }, refuge_pen: { k: 'box', hx: 3.4, hz: 2.7, h: 1.1 },
};
