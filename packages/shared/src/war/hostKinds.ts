import type { Footprint } from '../frontier/layout.ts';

/**
 * What the Host builds. Cut trunks with the bark still on where it came yesterday, fired brick where it
 * means to stay, and bottle-shaped kilns wherever there is clay. Structures like all others: colliders come
 * from here, models from client/src/render/env/kit/host. Boxes are half extents, every front looks towards +z.
 */
export type HostStructureKind =
  // Timber: watches, camps, forts
  | 'host_palisade' | 'host_post' | 'host_gate' | 'host_tower' | 'host_beacon' | 'host_stakes' | 'host_tollbar'
  // What an army has with it
  | 'host_tent' | 'host_pavilion' | 'host_banner' | 'host_hearth' | 'host_dump' | 'host_cage' | 'host_scaffold' | 'host_engine' | 'host_wagon' | 'host_board' | 'host_rack'
  // Brick and fire: works, strongholds, the Kiln
  | 'host_wall' | 'host_gatehouse' | 'host_bastion' | 'host_hall' | 'host_barracks' | 'host_forge' | 'host_kiln' | 'host_slag' | 'host_pots' | 'host_crane' | 'host_pit'
  // The Kiln alone
  | 'kiln_great' | 'kiln_wall' | 'kiln_gate' | 'kiln_tower' | 'kiln_seat' | 'kiln_stack'
  // What they leave behind
  | 'burnt_house' | 'burnt_barn' | 'felled' | 'crow_tree'
  // The same, after somebody has said no
  | 'host_palisade_burnt' | 'host_gate_burnt' | 'host_tower_burnt' | 'host_beacon_cold' | 'host_tent_burnt' | 'host_hearth_out' | 'host_cage_open' | 'host_engine_burnt' | 'host_wall_broken' | 'host_kiln_cold' | 'host_hall_burnt' | 'host_gatehouse_free' | 'host_bastion_cold'
  | 'free_banner' | 'free_shelter';

const box = (hx: number, hz: number, h: number): Footprint => ({ k: 'box', hx, hz, h }), round = (r: number, h: number): Footprint => ({ k: 'circle', r, h }), gate = (open: number, hx: number, hz: number, h: number): Footprint => ({ k: 'gate', open, hx, hz, h }), none: Footprint = { k: 'none' };
export const HOST_FOOTPRINTS: Readonly<Record<HostStructureKind, Footprint>> = {
  host_palisade: box(3, 0.45, 4), host_post: round(0.6, 5), host_gate: gate(2.7, 4.6, 0.9, 7), host_tower: box(1.7, 1.7, 10), host_beacon: round(2.3, 14), host_stakes: box(2.4, 0.5, 1.3), host_tollbar: gate(2.6, 3.4, 0.5, 1.4),
  host_tent: box(2, 2.8, 2.8), host_pavilion: box(3.4, 3.6, 5.4), host_banner: round(0.25, 1.5), host_hearth: round(0.95, 1.9), host_dump: box(2.3, 1.6, 2), host_cage: round(1.25, 2.8), host_scaffold: box(2.6, 1.3, 1.5), host_engine: box(1.7, 3.2, 4.4), host_wagon: box(1.2, 2.4, 1.5), host_board: box(1, 0.25, 1.5), host_rack: box(1.2, 0.4, 1.4),
  host_wall: box(3, 1.2, 7.5), host_gatehouse: gate(3, 6.6, 2.6, 13), host_bastion: round(3.3, 13), host_hall: box(7.6, 6.4, 15), host_barracks: box(6, 2.9, 5.6), host_forge: box(3.4, 2.8, 5), host_kiln: round(3.4, 13), host_slag: round(2.2, 1.5), host_pots: round(1.1, 1.3), host_crane: box(1.6, 1.6, 9), host_pit: none,
  kiln_great: round(15, 64), kiln_wall: box(8, 3.2, 20), kiln_gate: gate(5.4, 17, 7, 40), kiln_tower: round(6.4, 46), kiln_seat: round(24, 104), kiln_stack: round(3.6, 34),
  burnt_house: box(3.1, 2.6, 2.4), burnt_barn: box(4.6, 5.4, 3), felled: none, crow_tree: round(0.5, 6),
  host_palisade_burnt: box(2.4, 0.4, 1.4), host_gate_burnt: gate(3, 4.4, 0.8, 4), host_tower_burnt: box(1.6, 1.6, 3), host_beacon_cold: round(2.2, 3), host_tent_burnt: none, host_hearth_out: round(0.9, 0.8), host_cage_open: round(1.25, 1.4), host_engine_burnt: box(1.6, 2.8, 1.4), host_wall_broken: box(3, 1.3, 3), host_kiln_cold: round(3.4, 9), host_hall_burnt: box(7.6, 6.4, 8), host_gatehouse_free: gate(3, 6.6, 2.6, 13), host_bastion_cold: round(3.3, 13),
  free_banner: round(0.25, 1.5), free_shelter: box(2, 1.6, 2.2),
};
export const HOST_KINDS = Object.keys(HOST_FOOTPRINTS) as HostStructureKind[];
