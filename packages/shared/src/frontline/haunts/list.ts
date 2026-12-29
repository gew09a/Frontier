import { cos, sin } from '../../exact.ts';
import type { Doing } from '../../data/pastimes.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import type { FrontFoeId } from '../foes.ts';
import { standing } from '../install.ts';
import type { NodeId } from '../types.ts';

/**
 * Ground on which some of theirs are at work, all day, for whoever wants to fight: a lumber yard, a dig, a burial field. Nobody takes such a place and nobody
 * loses it, no war is decided there; people of ours want something done in it, and whoever goes there finds them standing about one by one, sixteen metres
 * apart, as in Briarvale, with a pair here and there where one has to look twice, and somebody with a name at the back.
 *
 * A further one is a row here, with its quests in tales/<land>/haunts.ts. All measures are metres to the right of the middle and ahead of it; ahead is where one comes from.
 */
type At = readonly [right: number, ahead: number];
export interface HauntFoes { readonly enemy: string; readonly at: readonly At[]; readonly doing?: Doing; /** What they turn to for it: the nearest of these. */ readonly by?: readonly At[]; readonly roam?: number; /** So much stronger than the place, in power. */ readonly more?: number; /** They stand together, and come together. */ readonly pair?: true; readonly backMs?: number }
export interface Haunt {
  readonly id: string; readonly node: NodeId; readonly name: string; readonly blurb: string; readonly x: number; readonly z: number; readonly yaw: number; /** For the map, and for whoever is sent there. */ readonly r: number; readonly power: number;
  /** Where nothing grows, in lobes that run into each other. */ readonly clears: readonly (readonly [right: number, ahead: number, r: number])[];
  readonly things: readonly (readonly [kind: StructureKind, right: number, ahead: number, yaw?: number, s?: number])[]; readonly foes: readonly HauntFoes[];
}
const BLOCKS: readonly At[] = [[6, 9], [-7, 18], [19, -5], [-25, -5], [31, -12], [-38, 14], [36, 16], [-20, 30], [22, 31], [-44, -14]];
export const HAUNTS: readonly Haunt[] = [
  {
    id: 'felling', node: 'shore.0' as NodeId, name: 'The Felling', blurb: 'A wood, until Tuesday. They want beams, and they are not asking what for.', x: -2048, z: 824, yaw: -2.915, r: 62, power: 97,
    clears: [[0, 0, 34], [-29, 14, 25], [31, 8, 25], [0, -33, 27], [2, 40, 21], [-37, -15, 20], [36, -19, 20]],
    things: [
      ['campfire', 0, 0], ['log_pile', -14, 5, 0.1, 1.4], ['log_pile', -14, 9.5, 0, 1.4], ['log_pile', -19.5, 7.5, 0.05, 1.4], ['log_pile', 15, 10, 1.5, 1.4], ['log_pile', 19.5, 10.5, 1.55, 1.4], ['log_pile', 27, 4, 1.4, 1.4], ['log_pile', -33, 21, 0.7, 1.4], ['log_pile', 30, 24, -0.6, 1.4],
      ['log_pile', -27, 27, 0.3, 1.5], ['log_pile', 12, 33, 1.2, 1.5], ['log_pile', 40, 8, 0.2, 1.4], ['log_pile', -41, -8, 1.3, 1.5], ['log_pile', -9, 41, 0.9, 1.3], ['log_pile', 25, -9, 0.8, 1.4], ['cord_wood', 41, 20, 0.5], ['cord_wood', -36, 26, 1], ['cord_wood', -9, -12, 0], ['cord_wood', -5.4, -12.2, 0.05], ['cord_wood', 11, -14, 0.2], ['cord_wood', 34, -20, 1.2], ['host_wagon', 3, 27, 0.35], ['host_wagon', -29, -1, 1.9], ['host_scaffold', -34, 4, 0.4],
      ...BLOCKS.map(([r, a], i) => ['chop_block', r, a, i * 1.3] as const),
      ['war_tent', -13, -31, 0.45], ['war_tent', 0, -36, 0], ['war_tent', 13, -31, -0.45], ['war_tent', -28, -25, 0.9], ['vhar_mast', 0, -24], ['vhar_hide', 25, -27, -0.9], ['host_rack', -7, -25, 0.3], ['host_pots', 5, -22], ['crates', 20, -19, 0.4], ['barrels', 22.5, -16.5],
      ['spike_wall', -13, 47, 0.15], ['spike_wall', 15, 46, -0.15], ['spike_wall', -38, 33, 0.7], ['spike_wall', 41, 29, -0.8], ['vhar_post', 1, 50], ['host_slag', -44, 4],
    ],
    foes: [
      { enemy: 'feller', doing: 'chop', by: BLOCKS, at: [[7.6, 10.2], [-8.4, 19.4], [20.4, -3.6], [-26.4, -6.4], [32.4, -13.6], [-39.4, 15.4], [37.4, 17.4], [-21.4, 31.4], [23.4, 32.4], [-45.2, -15.4]] },
      { enemy: 'hauler', roam: 7, at: [[0, 14], [-24, 13], [23, 6], [10, 40], [-6, 36], [38, 2]] },
      { enemy: 'barker', roam: 2, at: [[-34, -10], [42, -20], [-12, 6], [30, 20]] },
      { enemy: 'yard_hound', doing: 'sleep', at: [[-32, -30], [27, -34], [12, 21], [-48, 4], [48, 8]] },
      // Where one looks twice: the two on the wagon, and those before the tents.
      { enemy: 'hauler', pair: true, at: [[4.5, 23.5], [1, 23]] },
      { enemy: 'feller', pair: true, more: 2, doing: 'sit', by: [[0, 0]], at: [[-10, -27], [-7.5, -28.5]] },
      { enemy: 'barker', pair: true, more: 2, doing: 'warm', by: [[5, -22]], at: [[9, -24.5], [11.5, -26]] },
      { enemy: 'kerf', more: 5, doing: 'watch', by: [[0, 0]], at: [[0, -29.5]], backMs: 240_000 },
    ],
  },
];
/** From its own measures to those of the land. */
export const inHaunt = (h: Pick<Haunt, 'x' | 'z' | 'yaw'>, [right, ahead]: readonly [number, number, ...number[]]): { x: number; z: number } => { const s = sin(h.yaw), c = cos(h.yaw); return { x: h.x + right * c + ahead * s, z: h.z - right * s + ahead * c }; };
export const foeOf = (enemy: string): FrontFoeId => `front:${enemy}` as FrontFoeId;
const built = (h: Haunt): Structure[] => h.things.map(([kind, r, a, turn = 0, s = 1], i) => ({ kind, ...inHaunt(h, [r, a]), yaw: h.yaw + turn, s, seed: 700 + i * 7 }));
standing('haunts', () => ({ structures: HAUNTS.flatMap(built), clears: HAUNTS.flatMap((h) => h.clears.map((c) => ({ ...inHaunt(h, c), r: c[2] }))) }));
/** Nothing of the country's own lives there: they have seen to that. */
export const inAHaunt = (x: number, z: number, room = 0): boolean => HAUNTS.some((h) => (h.x - x) ** 2 + (h.z - z) ** 2 < (h.r + room) ** 2);
