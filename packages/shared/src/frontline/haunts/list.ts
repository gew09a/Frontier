import { cos, sin } from '../../exact.ts';
import type { Doing } from '../../data/pastimes.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import type { FrontFoeId } from '../foes.ts';
import { standing } from '../install.ts';
import { byRoad, off } from '../jobs/anchor.ts';
import { BELLOWS, BOUGH, MEADOW, PITS, STAIR, TEETH } from '../tales/shore/nodes.ts';
import type { NodeId } from '../types.ts';

/**
 * Ground on which some of theirs are at work, all day, for whoever wants to fight: a lumber yard, a dig, a burial field. Nobody takes such a place and nobody
 * loses it, no war is decided there; people of ours want something done in it, and whoever goes there finds them standing about one by one, sixteen metres
 * apart, as in Briarvale, with a pair here and there where one has to look twice, and somebody with a name at the back.
 *
 * A further one is a row here, with its quests in tales/<land>/haunts.ts. All measures are metres to the right of the middle and ahead of it; ahead is where one comes from.
 */
type At = readonly [right: number, ahead: number];
export interface HauntFoes { readonly enemy: string; /** The last of them is this one instead, and one of the same pack. */ readonly last?: string; readonly at: readonly At[]; readonly doing?: Doing; /** What they turn to for it: the nearest of these. */ readonly by?: readonly At[]; readonly roam?: number; /** So much stronger than the place, in power. */ readonly more?: number; /** They stand together, and come together. */ readonly pair?: true; readonly backMs?: number }
export interface Haunt {
  readonly id: string; readonly node: NodeId; readonly name: string; readonly blurb: string; readonly x: number; readonly z: number; readonly yaw: number; /** Not the Vhar: the dead get up there, and whose ground it lies on is all the same to them (theirs.ts). */ readonly dead?: true; /** For the map, and for whoever is sent there. */ readonly r: number; readonly power: number;
  /** And the ground there is beaten earth and ash. */ readonly worn?: true;
  /** Where nothing grows, in lobes that run into each other. */ readonly clears: readonly (readonly [right: number, ahead: number, r: number])[];
  readonly things: readonly (readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number])[]; readonly foes: readonly HauntFoes[];
}
const BLOCKS: readonly At[] = [[6, 9], [-7, 18], [19, -5], [-25, -5], [31, -12], [-38, 14], [36, 16], [-20, 30], [22, 31], [-44, -14]];
/** Faces on posts, in a ring that is open to whoever comes: right, ahead, and which way they look: at the stone in the middle. */
const RING: readonly (readonly [right: number, ahead: number, yaw: number])[] = Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i - 4) * 0.56; return [Math.round(sin(a) * 105) / 10, Math.round(cos(a) * 105) / 10 - 3, a + Math.PI] as const; });
export const HAUNTS: readonly Haunt[] = [
  {
    id: 'felling', node: 'shore.0' as NodeId, name: 'The Sawmill', blurb: 'A sawmill by the road, taken by the Vhar.', x: 428, z: -790, yaw: 5.4, r: 62, power: 97,
    clears: [[0, 0, 34], [-29, 14, 25], [31, 8, 25], [0, -33, 27], [2, 40, 21], [-37, -15, 20], [36, -19, 20]],
    things: [
      ['campfire', 0, 0], ['log_pile', -14, 5, 0.1, 1.4], ['log_pile', -14, 9.5, 0, 1.4], ['log_pile', -19.5, 7.5, 0.05, 1.4], ['log_pile', 15, 10, 1.5, 1.4], ['log_pile', 19.5, 10.5, 1.55, 1.4], ['log_pile', 27, 4, 1.4, 1.4], ['log_pile', -33, 21, 0.7, 1.4], ['log_pile', 30, 24, -0.6, 1.4],
      ['log_pile', -27, 27, 0.3, 1.5], ['log_pile', 12, 33, 1.2, 1.5], ['log_pile', 40, 8, 0.2, 1.4], ['log_pile', -41, -8, 1.3, 1.5], ['log_pile', -9, 41, 0.9, 1.3], ['log_pile', 25, -9, 0.8, 1.4], ['cord_wood', 41, 20, 0.5], ['cord_wood', -36, 26, 1], ['cord_wood', -9, -12, 0], ['cord_wood', -5.4, -12.2, 0.05], ['cord_wood', 11, -14, 0.2], ['cord_wood', 34, -20, 1.2], ['host_wagon', 3, 27, 0.35], ['host_wagon', -29, -1, 1.9], ['host_scaffold', -34, 4, 0.4],
      ...BLOCKS.map(([r, a], i) => ['chop_block', r, a, i * 1.3] as const),
      ['war_tent', -13, -31, 0.45], ['war_tent', 0, -36, 0], ['war_tent', 13, -31, -0.45], ['war_tent', -28, -25, 0.9], ['vhar_mast', 0, -24], ['vhar_banner', 3.8, -24.6, 0, 1.5], ['vhar_torch', -2.8, -21.8], ['vhar_hide', 25, -27, -0.9], ['host_rack', -7, -25, 0.3], ['host_pots', 5, -22], ['crates', 20, -19, 0.4], ['barrels', 22.5, -16.5],
      ['spike_wall', -13, 47, 0.15], ['spike_wall', 15, 46, -0.15], ['spike_wall', -38, 33, 0.7], ['spike_wall', 41, 29, -0.8], ['vhar_post', 1, 50], ['host_slag', -44, 4],
    ],
    foes: [
      { enemy: 'feller', doing: 'chop', by: BLOCKS, at: [[7.6, 10.2], [-8.4, 19.4], [-26.4, -6.4], [32.4, -13.6], [37.4, 17.4], [-21.4, 31.4], [-45.2, -15.4]] },
      { enemy: 'hauler', roam: 7, at: [[0, 14], [-24, 13], [23, 6], [10, 40], [38, 2]] },
      { enemy: 'barker', roam: 2, at: [[-34, -10], [42, -20], [-12, 6], [30, 20]] },
      { enemy: 'yard_hound', doing: 'sleep', at: [[-32, -30], [27, -34], [12, 21], [-48, 4], [48, 8]] },
      // Where one looks twice: the two on the wagon, and those before the tents.
      { enemy: 'hauler', pair: true, at: [[4.5, 23.5], [1, 23]] },
      { enemy: 'feller', pair: true, more: 2, doing: 'sit', by: [[0, 0]], at: [[-10, -27], [-7.5, -28.5]] },
      { enemy: 'barker', pair: true, more: 2, doing: 'warm', by: [[5, -22]], at: [[9, -24.5], [11.5, -26]] },
      { enemy: 'kerf', more: 5, doing: 'watch', by: [[0, 0]], at: [[0, -29.5]], backMs: 240_000 },
      // Slaves among them: about one in eight at every place of work, elves with the timber and in the fields, dwarves in the pits and at the loads.
      { enemy: 'elf_feller', doing: 'chop', by: BLOCKS, at: [[20.4, -3.6], [-39.4, 15.4], [23.4, 32.4]] },
      { enemy: 'dwarf_hauler', roam: 7, at: [[-6, 36]] },
    ],
  },
  {
    id: 'scratchings', node: 'shore.0' as NodeId, name: 'The Iron Diggings', blurb: 'The Vhar are digging for iron here.', x: -38, z: -340, yaw: 2.36, r: 56, power: 98,
    clears: [[0, 0, 30], [-26, -12, 22], [27, -10, 22], [3, -34, 22], [-4, 32, 20], [24, 22, 17]],
    things: [
      ['host_pit', 0, -6, 0, 1.3], ['host_crane', -9, -14, 0.5], ['host_slag', -20, -4, 0.3, 1.4], ['host_slag', 22, -14, 1, 1.5], ['host_slag', 14, 12, 0.6, 1.2], ['host_slag', -28, -20, 2, 1.5], ['ore_cart', 8, 4, 0.9], ['ore_cart', -12, 10, 2.2], ['ore_cart', 26, 2, 0.2],
      ['host_scaffold', 12, -20, 0.2], ['war_tent', -8, -40, 0.3], ['war_tent', 7, -42, -0.2], ['war_tent', 20, -36, -0.6], ['campfire', 3, -32], ['host_rack', -14, -32, 0.5], ['crates', 14, -30, 0.3], ['barrels', -4, 20, 0.2], ['host_wagon', 6, 24, 0.5], ['vhar_mast', 0, -26], ['vhar_banner', 3.8, -26.6, 0, 1.5], ['vhar_torch', -2.8, -23.8], ['spike_wall', -14, 40, 0.2], ['spike_wall', 12, 40, -0.2], ['vhar_post', 0, 44],
    ],
    foes: [
      { enemy: 'digger', doing: 'dig', at: [[-19, 2], [20, -8], [-31, -14], [30, -16], [6, 12], [-26, -28]] },
      { enemy: 'hauler', roam: 8, at: [[-8, 24], [18, 30], [24, 2]] },
      { enemy: 'sifter', roam: 2, at: [[-33.5, 1.5], [34.5, -6], [0, 36], [-16, -18]] },
      { enemy: 'digger', pair: true, doing: 'dig', at: [[-3, -12.5], [4, -12.5]] },
      { enemy: 'hauler', pair: true, more: 2, doing: 'sit', by: [[3, -32]], at: [[-1, -33.5], [0.5, -35.5]] },
      { enemy: 'old_seam', more: 4, doing: 'watch', by: [[0, -6]], at: [[9, -36]], backMs: 240_000 },
      { enemy: 'dwarf_digger', doing: 'dig', at: [[16, 17], [32, 8]] },
      { enemy: 'dwarf_hauler', roam: 8, at: [[-14, 12]] },
    ],
  },
  {
    id: 'graves', node: 'shore.0' as NodeId, name: 'The Old Burial Ground', blurb: 'The dead are rising here.', dead: true, x: -524, z: -1022, yaw: 2.6, r: 56, power: 97,
    clears: [[0, 0, 30], [-24, 10, 22], [26, 6, 23], [-6, -28, 23], [20, -24, 20], [4, 30, 18]],
    things: [
      ...([[-8, 12], [-4, 12.4], [0, 12], [4, 12.5], [8, 12], [-9, 5], [-4.5, 5.3], [5, 5], [9.5, 5.4], [-24, 14], [-20, 14.4], [-28, 13.6], [-26, 7], [-22, 7.2], [24, 10], [28, 10.3], [32, 9.6], [26, 3], [30, 3.4], [-10, -20], [-5.5, -20.4], [-1, -20], [18, -18], [22, -17], [-12, -27], [23, -23.5]] as const).map(([r, a], i) => ['gravestone', r, a, ((i * 37) % 9) * 0.06 - 0.24, 0.9 + ((i * 13) % 5) * 0.08] as const),
      ['barrow_door', -4, -40, 0, 1], ['grave_light', -9, -36], ['grave_light', 2, -36], ['grave_light', 0, 26], ['grave_light', 16, 0], ['bone_pile', 12, -8, 0.4], ['bone_pile', -18, -6, 1.2], ['tomb_column', -12, 30, 0.1], ['tomb_column', 12, 30, -0.1],
    ],
    foes: [
      { enemy: 'well_dressed', roam: 4, at: [[-13, 16], [14, 16], [-30, 18], [36, 14], [-34, 2], [20, 4], [36, -4], [-16, -12], [10, -16], [30, -20], [0, 22], [-22, -26]] },
      { enemy: 'hired_mourner', roam: 1, at: [[-6, 8], [27, 6.5], [-24, 10], [20, -30]] },
      { enemy: 'well_dressed', pair: true, more: 1, at: [[-7, -23.5], [-3, -23.5]] },
      { enemy: 'hired_mourner', pair: true, more: 1, at: [[-10, -34], [3, -34]] },
      { enemy: 'sexton', more: 4, doing: 'dig', at: [[-4, -32]], backMs: 240_000 },
    ],
  },
  {
    id: 'kennels', node: 'shore.0' as NodeId, name: 'The Kennels', blurb: 'The Vhar breed war hounds here.', x: 282, z: -552, yaw: -2.05, r: 54, power: 100,
    clears: [[0, 0, 29], [-26, 6, 22], [26, 2, 22], [0, -30, 22], [-20, -22, 19], [22, -22, 18], [0, 30, 18]],
    things: [
      ['host_cage', -20, 2, 0.4], ['host_cage', -26, 9, 1.1], ['host_cage', 21, 4, -0.5], ['host_cage', 27, -4, -1.2], ['host_cage', -14, -18, 0.3], ['host_cage', 16, -20, -0.4], ['bone_pile', 0, 4, 0.2, 1.4], ['bone_pile', -10, 14, 0.9], ['bone_pile', 12, 10, 2], ['host_pots', -4, -8], ['campfire', 3, -14],
      ['vhar_hide', -30, -10, 0.8], ['vhar_hide', 32, -14, -0.8], ['war_tent', -7, -36, 0.2], ['war_tent', 8, -37, -0.2], ['host_rack', 14, -30, -0.4], ['vhar_mast', 0, -24], ['vhar_banner', 3.8, -24.6, 0, 1.5], ['vhar_torch', -2.8, -21.8], ['spike_wall', -16, 36, 0.3], ['spike_wall', 16, 36, -0.3], ['vhar_fence', -34, 18, 0.9], ['vhar_fence', 35, 14, -0.9],
    ],
    foes: [
      { enemy: 'kennel_hound', roam: 5, at: [[-12, 24], [14, 26], [-34, 6], [36, 4], [-22, 18], [24, 16], [-34, -18], [34, -22], [2, 12]] },
      { enemy: 'houndkeeper', roam: 5, at: [[-16, 6], [16, -2], [0, 34], [-22, -14], [24, -14]] },
      { enemy: 'kennel_hound', pair: true, doing: 'feed', at: [[-2, 5], [2.5, 3]] },
      { enemy: 'houndkeeper', pair: true, more: 2, doing: 'warm', by: [[3, -14]], at: [[1, -17], [5.5, -16.5]] },
      { enemy: 'old_mother', more: 4, doing: 'sleep', at: [[0, -31]], backMs: 240_000 },
    ],
  },
  // ── On the plains: for whoever wears something he has made himself ──
  {
    id: 'rows', node: 'shore.0' as NodeId, name: 'The Flax Fields', blurb: 'Vhar workers are stripping the flax.', x: 385, z: -1268, yaw: -0.94, r: 58, power: 103,
    clears: [[0, 0, 32], [-28, 8, 24], [28, 6, 24], [0, -32, 24], [0, 34, 20], [-30, -22, 18], [30, -22, 18]],
    things: [
      ...([[-24, 16], [-12, 17], [0, 16], [12, 17], [24, 16], [-26, 2], [-13, 1], [13, 2], [26, 1], [-24, -13], [24, -12]] as const).map(([r, a], i) => ['host_rack', r, a, (i % 3) * 0.12 - 0.1, 1] as const),
      ['host_wagon', 6, 30, 0.6], ['host_wagon', -36, -6, 1.7], ['campfire', 0, -20], ['war_tent', -9, -34, 0.3], ['war_tent', 5, -37, -0.1], ['war_tent', 18, -32, -0.6], ['crates', -18, -28, 0.4], ['barrels', 13, -24, 0.1], ['vhar_mast', 0, -27], ['vhar_banner', 3.8, -27.6, 0, 1.5], ['vhar_torch', -2.8, -24.8], ['vhar_post', -2, 46], ['spike_wall', 14, 43, -0.2], ['spike_wall', -17, 43, 0.2],
    ],
    foes: [
      { enemy: 'gleaner', roam: 4, at: [[-19, 22], [-6, 22], [8, 22], [20, 22], [-32, 8], [-19, 7], [19, 7], [33, 6], [32, -12]] },
      { enemy: 'row_caller', roam: 2, at: [[-9, 11], [12, 10], [-20, -6], [18, -7], [0, 36]] },
      { enemy: 'gleaner', pair: true, more: 1, doing: 'talk', at: [[2, 27.5], [4.5, 26.5]] },
      { enemy: 'gleaner', pair: true, more: 2, doing: 'sit', by: [[0, -20]], at: [[-3, -22.5], [3, -23]] },
      { enemy: 'mother_tow', more: 4, doing: 'warm', by: [[0, -20]], at: [[0, -31]], backMs: 240_000 },
      { enemy: 'elf_gleaner', roam: 4, at: [[-32, -10], [0, 6]] },
    ],
  },
  {
    id: 'droves', node: 'shore.0' as NodeId, name: 'The Drovers\' Camp', blurb: 'The Vhar gather stolen herds here.', x: 178, z: -168, yaw: -2.95, r: 54, power: 102,
    clears: [[0, 0, 30], [-26, 4, 22], [27, -4, 22], [0, -30, 22], [2, 30, 18]],
    things: [
      ['vhar_fence', -10, 12, 0.1], ['vhar_fence', -3, 13, 0], ['vhar_fence', 4, 12.6, -0.1], ['vhar_fence', -14, 6, 1.4], ['vhar_fence', 9, 6, 1.7], ['vhar_fence', -10, -2, 0.1], ['vhar_fence', 4, -2.4, -0.1], ['bone_pile', 20, 6, 0.4], ['vhar_hide', 26, -8, -0.7], ['vhar_hide', 30, 0, -1.2], ['vhar_hide', -28, -8, 0.8], ['host_pots', 14, -12],
      ['campfire', 0, -16], ['war_tent', -10, -30, 0.4], ['war_tent', 4, -34, 0], ['war_tent', 17, -28, -0.5], ['host_wagon', -24, 14, 0.9], ['vhar_mast', -3, -23], ['vhar_banner', 0.8, -23.6, 0, 1.5], ['vhar_torch', -5.8, -20.8], ['vhar_post', 1, 40], ['spike_wall', 17, 36, -0.3], ['spike_wall', -15, 37, 0.3],
    ],
    foes: [
      { enemy: 'drover', roam: 6, at: [[-22, 22], [16, 22], [-34, 4], [34, 8], [-20, -8], [22, -14], [0, 26], [36, -10]] },
      { enemy: 'drove_dog', roam: 7, at: [[-6, 20], [10, 16], [-20, 8], [16, 0], [-34, -12], [0, -8]] },
      { enemy: 'drover', pair: true, more: 1, doing: 'sit', by: [[0, -16]], at: [[-3, -18.5], [3, -18.5]] },
      { enemy: 'drove_dog', pair: true, doing: 'feed', at: [[19, 8], [21.5, 8.5]] },
      { enemy: 'hask', more: 4, doing: 'watch', by: [[0, 5]], at: [[-3, -28]], backMs: 240_000 },
    ],
  },
  {
    id: 'picked', node: 'shore.0' as NodeId, name: 'The Old Battlefield', blurb: 'Ghouls and fallen soldiers haunt this field.', dead: true, x: 655, z: -850, yaw: -1.3, r: 60, power: 107,
    clears: [[0, 0, 34], [-30, 10, 25], [30, 8, 25], [0, -34, 25], [0, 36, 20], [-32, -20, 19], [32, -20, 19]],
    things: [
      ['host_palisade_burnt', -12, 26, 0.2], ['host_palisade_burnt', 14, 27, -0.3], ['host_tent_burnt', -26, 8, 0.8], ['host_tent_burnt', 25, 10, -0.6], ['host_tent_burnt', 10, -10, 0.2], ['host_engine_burnt', -8, -6, 0.9], ['host_engine_burnt', 32, -14, -1], ['host_tower_burnt', -30, -20, 0.5, 0.9],
      ['bone_pile', 0, 10, 0.3], ['bone_pile', -16, -14, 1.2, 1.3], ['bone_pile', 18, -2, 2], ['bone_pile', 4, -24, 0.8, 1.3], ['bone_pile', -36, 18, 1.6], ['char_ring', 0, 0], ['char_ring', 20, -26], ['host_stakes', 0, 34, 0], ['host_stakes', -20, 32, 0.3], ['host_stakes', 21, 32, -0.3], ['host_wagon', -4, -38, 0.2], ['crates', 3, -36, 0.5],
    ],
    foes: [
      { enemy: 'picker', roam: 7, at: [[-6, 14], [12, 14], [-22, -4], [26, -6], [-38, 4], [38, 6], [-14, -26], [16, -20], [0, 28]] },
      { enemy: 'not_relieved', roam: 3, at: [[-18, 22], [20, 22], [-32, 14], [33, 16], [-36, -14], [36, -24], [0, -14], [-6, 40]] },
      { enemy: 'picker', pair: true, more: 1, doing: 'feed', at: [[-14, -16], [-17.5, -15.5]] },
      { enemy: 'not_relieved', pair: true, more: 1, doing: 'watch', by: [[0, 30]], at: [[-6, -31], [5, -31]] },
      { enemy: 'paymaster', more: 4, doing: 'watch', by: [[0, 0]], at: [[-1, -34.5]], backMs: 240_000 },
    ],
  },
  // ── Small camps further out, beside the roads: people of the country are held there, and what the Vhar have taken from them (jobs/) ──
  {
    id: 'stockade', node: STAIR, name: 'The Prison Camp', blurb: 'The Vhar hold prisoners from the villages here.', x: -300, z: -1475, yaw: -2.44, r: 36, power: 108,
    clears: [[0, 0, 28], [-17, -8, 16], [17, -8, 16], [0, 18, 16]],
    things: [
      ['campfire', 0, -4], ['war_tent', -10, -27, 0.3], ['war_tent', 11, -27, -0.3], ['vhar_mast', 0, -14], ['vhar_banner', 3.8, -14.6, 0, 1.5], ['vhar_torch', -2.8, -11.8], ['host_rack', -8, -12, 0.4], ['crates', 9, -13, 0.3], ['barrels', 11.5, -11],
      ['spike_wall', -9, 27, 0.1], ['spike_wall', 9, 27, -0.1], ['spike_wall', -21, 21, 0.7], ['spike_wall', 22, 20, -0.7], ['vhar_fence', -28, 6, 1.4], ['vhar_fence', 28, 6, 1.7], ['vhar_post', 0, 32],
    ],
    foes: [
      { enemy: 'hauler', roam: 5, at: [[-14, 2], [14, 0], [0, 24], [0, 8]] },
      { enemy: 'yard_hound', doing: 'sleep', at: [[-17, 20], [18, 19], [-25, -14]] },
      { enemy: 'barker', roam: 2, at: [[-26, 2], [27, -2]] },
      { enemy: 'hauler', pair: true, more: 2, doing: 'sit', by: [[0, -4]], at: [[-3, -6.5], [3, -6.5]] },
    ],
  },
  {
    id: 'depot', node: MEADOW, name: 'The Grain Depot', blurb: 'The harvest of the villages is stored here for the Vhar army.', x: 785, z: -1805, yaw: -2.34, r: 36, power: 108,
    clears: [[0, 0, 28], [-16, -8, 16], [16, -8, 16], [0, 18, 16]],
    things: [
      ['host_wagon', 4, 2, 0.6], ['host_wagon', -12, -1, 1.4], ['sack_heap', 12, 1, 0.3], ['sack_heap', -5, 7, 1.1], ['sack_heap', 6, -16, 0.4], ['crates', -13, -14, 0.2], ['campfire', 0, -18], ['war_tent', -9, -28, 0.3], ['war_tent', 9, -28, -0.3], ['vhar_mast', 0, -24], ['vhar_banner', 3.8, -24.6, 0, 1.5], ['vhar_torch', -2.8, -21.8],
      ['spike_wall', -13, 27, 0.2], ['spike_wall', 14, 27, -0.2], ['vhar_post', 0, 31], ['vhar_fence', -28, 4, 1.4], ['vhar_fence', 28, 2, 1.7],
    ],
    foes: [
      { enemy: 'gleaner', roam: 5, at: [[-13, 21], [4, 21], [16, 20], [-25, 2], [8, 8]] },
      { enemy: 'elf_gleaner', roam: 5, at: [[25, 0]] },
      { enemy: 'row_caller', roam: 2, at: [[-14, 3], [14, -14]] },
      { enemy: 'yard_hound', doing: 'sleep', at: [[-22, 15], [25, 13]] },
      { enemy: 'hauler', pair: true, more: 2, doing: 'sit', by: [[0, -18]], at: [[-3, -20.5], [3, -20.5]] },
    ],
  },
  {
    id: 'landing', node: TEETH, name: 'The Boat Landing', blurb: 'The Vhar land supplies on this beach.', x: 115, z: 1060, yaw: -1.96, r: 34, power: 108,
    clears: [[0, 0, 26], [-16, -8, 15], [16, -8, 15], [0, 17, 15]],
    things: [
      ['campfire', 0, -6], ['crates', -8, 3, 0.4], ['barrels', -5.5, 5], ['crates', 9, 2, 0.1], ['sack_heap', 6, 6, 0.9], ['fish_rack', -14, 1, 1.2], ['host_wagon', 5, -13, 1.2], ['war_tent', -12, -26, 0.4], ['war_tent', 2, -29, 0], ['vhar_mast', 0, -20], ['vhar_banner', 3.8, -20.6, 0, 1.5], ['vhar_torch', -2.8, -17.8], ['vhar_post', 14, -26],
    ],
    foes: [
      { enemy: 'hauler', roam: 5, at: [[-12, 13], [6, 12], [17, 12], [21, 1]] },
      { enemy: 'dwarf_hauler', roam: 5, at: [[-19, 3]] },
      { enemy: 'barker', roam: 2, at: [[-3, 14], [24, -9], [-24, -8]] },
      { enemy: 'hauler', pair: true, more: 1, doing: 'warm', by: [[0, -6]], at: [[-3, -8], [3, -8]] },
      { enemy: 'yard_hound', doing: 'sleep', at: [[12, -20], [-13, -14]] },
    ],
  },
  {
    // For a party of five: they stand in threes, and they are soldiers.
    id: 'siegeyard', node: BOUGH, name: 'The Siege Yard', blurb: 'The Vhar build siege engines here.', ...byRoad(BOUGH, PITS, 488, -47), r: 40, power: 130,
    clears: [[0, 0, 32], [-20, -10, 18], [20, -10, 18], [0, 20, 18]],
    things: [
      ['log_pile', -9, 4, 0.2, 1.4], ['log_pile', 10, 3, 1.4, 1.4], ['chop_block', -6, 9], ['chop_block', 8, 10], ['host_scaffold', -14, -8, 0.6], ['host_crane', 13, -14, -0.4], ['campfire', 0, -14], ['war_tent', -16, -33, 0.4], ['war_tent', 0, -36, 0], ['war_tent', 16, -33, -0.4], ['vhar_mast', 0, -28], ['vhar_banner', 3.8, -28.6, 0, 1.5], ['vhar_torch', -2.8, -25.8], ['host_rack', -7, -24, 0.3],
      ['spike_wall', -16, 32, 0.2], ['spike_wall', 17, 32, -0.2], ['spike_wall', -31, 20, 0.8], ['spike_wall', 32, 19, -0.8], ['vhar_post', 0, 37],
    ],
    foes: [
      { enemy: 'spear', last: 'elf_spear', pair: true, at: [[-15, 17], [-13, 19.5], [-17, 19.5]] },
      { enemy: 'axe', last: 'dwarf_axe', pair: true, at: [[14, 17], [16.5, 19], [12.5, 19.5]] },
      { enemy: 'spear', pair: true, at: [[-22, -2], [-20, 0.5], [-24, 0.5]] },
      { enemy: 'slinger', pair: true, at: [[21, -2], [23.5, 0.5], [19, 0.5]] },
      { enemy: 'shield', pair: true, more: 2, at: [[-2.5, 4], [2.5, 4]] },
      { enemy: 'axe', pair: true, more: 2, doing: 'sit', by: [[0, -14]], at: [[-3, -16.5], [0, -17.5], [3, -16.5]] },
      { enemy: 'breaker', more: 2, doing: 'watch', by: [[0, 0]], at: [[0, -25]], backMs: 240_000 },
      { enemy: 'hound', doing: 'sleep', at: [[-28, -16], [29, -15]] },
    ],
  },
  // Where they bring people at night. One sees the place before or after: the stone, the fires, the faces, cages with nobody in them.
  {
    id: 'ritual', node: 'shore.5' as NodeId, name: 'The Ritual Ground', blurb: 'The Vhar bring prisoners to the altar here.', x: 1001, z: -979, yaw: 0.1, r: 46, power: 120, worn: true,
    clears: [[0, 0, 26], [-20, 14, 18], [20, 14, 18], [0, 30, 16], [-18, -18, 17], [18, -18, 17]],
    things: [
      ['vhar_altar', 0, -3, 0, 1.2], ...RING.map(([r, a, yaw], i) => ['vhar_mask', r, a, yaw, 1 + (i % 3) * 0.12] as const), ['vhar_torch', -4.4, 3.4, 0, 1.2], ['vhar_torch', 4.4, 3.4, 0, 1.2], ['vhar_shackles', -6.4, 5.4, 0.5], ['vhar_shackles', 6.6, 5.2, -0.5], ['vhar_shackles', 0, 8.4],
      ['vhar_cages', -19, 5, 1.1], ['vhar_cages', 19.5, 3, -1.15], ['vhar_banner', -8, -15, 0.15, 1.6], ['vhar_banner', 8, -15, -0.15, 1.6], ['vhar_tusk', -7.4, 25, 0, 1.2], ['vhar_tusk', 7.4, 25, 3.1, 1.2], ['vhar_torch', -5, 19], ['vhar_torch', 5, 19], ['vhar_torch', -5, 31], ['vhar_torch', 5, 31],
      ['war_tent', -15, -22, 0.5], ['war_tent', 0, -27, 0], ['war_tent', 15, -22, -0.5], ['campfire', 6, -20], ['bone_pile', -12, -7, 0.4, 1.2], ['bone_pile', 13, -8, 1.6], ['char_ring', -22, 18], ['char_ring', 23, 17], ['field_stumps', -30, 8], ['field_stumps', 28, 24], ['field_stumps', -14, 33, 1], ['field_stumps', 32, -6, 2],
    ],
    foes: [
      { enemy: 'acolyte', doing: 'watch', by: [[0, -3]], at: [[-9.5, 12], [9.5, 12]] },
      { enemy: 'acolyte', roam: 3, at: [[-26, -6], [27, -10], [-20, 26], [21, 27]] },
      { enemy: 'cage_guard', roam: 2, at: [[-15, 11], [15.5, 9.5], [-30, 16], [32, 12], [0, 37]] },
      { enemy: 'cage_guard', pair: true, more: 1, doing: 'warm', by: [[6, -20]], at: [[8.4, -17.6], [3.4, -18.4]] },
      { enemy: 'blood_priest', more: 4, doing: 'watch', by: [[0, -3]], at: [[0, -7.6]], backMs: 240_000 },
    ],
  },
  {
    id: 'fire_hill', node: 'shore.11' as NodeId, name: 'The Fire Hill', blurb: 'The Vhar keep a great fire burning on this hill.', x: 1416, z: 1510, yaw: -1.0, r: 44, power: 142, worn: true,
    clears: [[0, 0, 26], [-20, 10, 18], [20, 10, 18], [0, 28, 15], [-16, -20, 16], [16, -20, 16]],
    things: [
      ['campfire', 0, 0, 0, 2.6], ...RING.map(([r, a, yaw], i) => ['vhar_mask', r * 0.86, (a + 3) * 0.86, yaw, 1.15 + (i % 3) * 0.12] as const), ['vhar_altar', 0, 9.6, 3.1416], ['vhar_shackles', -4, 13.4, 0.4], ['vhar_shackles', 4, 13.4, -0.4], ['vhar_firetower', -20, -13, 0.6, 1.25], ['vhar_drum', 17.5, -8, -0.9],
      ['vhar_cages', -20, 9, 1.2], ['vhar_banner', -9.6, -14, 0.2, 1.75], ['vhar_banner', 9.6, -15, -0.2, 1.75], ['vhar_tusk', -7, 24, 0, 1.3], ['vhar_tusk', 7, 24, 3.1, 1.3], ['vhar_torch', -4.8, 20], ['vhar_torch', 4.8, 20], ['vhar_torch', -4.8, 30], ['vhar_torch', 4.8, 30],
      ['cord_wood', -14, 0.5, 1.3], ['cord_wood', 14, 2.6, 1.7], ['log_pile', -15, 4, 1.2, 1.2], ['war_tent', -6, -26, 0.2], ['war_tent', 7, -27, -0.2], ['bone_pile', 12, -14, 0.6, 1.2], ['char_ring', 22, 14], ['char_ring', -14, 24], ['field_stumps', 28, 4], ['field_stumps', -29, -2, 1], ['field_stumps', 18, 26, 2], ['field_stumps', -26, 20, 1.4],
    ],
    foes: [
      { enemy: 'acolyte', doing: 'watch', by: [[0, 0]], at: [[-10.5, 6], [10.5, 6]] },
      { enemy: 'acolyte', roam: 3, at: [[-28, 4], [29, -8], [17, 22]] },
      { enemy: 'cage_guard', roam: 2, at: [[-15, 14], [24, 6], [-14, 32], [13, 33], [0, 36]] },
      { enemy: 'cage_guard', pair: true, more: 1, at: [[-1.8, -19], [2.4, -19.4]] },
      { enemy: 'fire_keeper', more: 4, doing: 'warm', by: [[0, 0]], at: [[0, -5]], backMs: 240_000 },
    ],
  },
];
/** From its own measures to those of the land. */
export const inHaunt = (h: Pick<Haunt, 'x' | 'z' | 'yaw'>, [right, ahead]: readonly [number, number, ...number[]]): { x: number; z: number } => { const s = sin(h.yaw), c = cos(h.yaw); return { x: h.x + right * c + ahead * s, z: h.z - right * s + ahead * c }; };
export const foeOf = (enemy: string): FrontFoeId => `front:${enemy}` as FrontFoeId;
const built = (h: Haunt): Structure[] => h.things.map(([kind, r, a, turn = 0, s = 1], i) => ({ kind, ...inHaunt(h, [r, a]), yaw: h.yaw + turn, s, seed: 700 + i * 7 }));
/** What a place of theirs is made of and nobody of ours would leave standing: it goes with them (theirs.ts). Beams, blocks, slag and the pit stay. */
const THEIRS = /^(vhar_|war_tent$|spike_wall$|campfire$|host_(cage|rack|pots|wagon|scaffold)$)/;
const comesAndGoes = (h: Haunt, q: Structure): boolean => !h.dead && THEIRS.test(q.kind);
export const thingsOfTheirs = (h: Haunt): Structure[] => built(h).filter((q) => comesAndGoes(h, q));
standing('haunts', () => ({ structures: HAUNTS.flatMap((h) => built(h).filter((q) => !comesAndGoes(h, q))), clears: HAUNTS.flatMap((h) => h.clears.map((c) => ({ ...inHaunt(h, c), r: c[2] }))) }));
/** Nothing of the country's own lives there: they have seen to that. */
export const inAHaunt = (x: number, z: number, room = 0, /** They have left these. */ gone: readonly string[] = []): boolean => HAUNTS.some((h) => !gone.includes(h.id) && (h.x - x) ** 2 + (h.z - z) ** 2 < (h.r + room) ** 2);
