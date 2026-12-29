import { cos, sin } from '../../exact.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { hashString } from '../../rng.ts';
import type { WildDef } from '../types.ts';
import type { Trouble } from './types.ts';

/**
 * A war gate of the Vhar, as it stands there: their singers have raised it behind our lines, and whoever leaves it alone finds a camp round it. The
 * gate looks ahead (+z of its place); its three drums stand where kinds.ts puts them and are no structures, because one breaks them. Server and page both ask this.
 */
export const GATES = ['vhar_wargate', 'vhar_wargate_high', 'vhar_wargate_great'] as const satisfies readonly StructureKind[];
/** Of the way through, for each of them: half its width at the foot, and how high it is. The model and the smoke in it keep to that (client render/frontline/wargateKit.ts). */
export const GATE_FORM: Readonly<Record<(typeof GATES)[number], { open: number; high: number }>> = { vhar_wargate: { open: 1.9, high: 5.6 }, vhar_wargate_high: { open: 2.5, high: 8.2 }, vhar_wargate_great: { open: 3.2, high: 11.4 } };
/** [stage it comes with, kind, right, ahead, yaw, scale]. */
type Piece = readonly [from: number, kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const CAMP: readonly Piece[] = [
  // The first hour: a fire on either side, and what the singers carried here on their backs.
  [0, 'campfire', -5.6, 5.4], [0, 'campfire', 5.8, 5.2], [0, 'vhar_post', -3.5, 7.4, 0.15], [0, 'vhar_post', 3.7, 7.2, -0.2], [0, 'vhar_hide', 6.6, -5.2, 2.5], [0, 'bone_pile', -3.8, -4.4, 0.6], [0, 'log_pile', -6.6, -4.6, 0.7],
  // Nobody has come: they put up something to sleep in, and something to be seen by.
  [1, 'vhar_mast', -4.4, -6.2], [1, 'vhar_mast', 4.6, -6.4], [1, 'hide_hut', -9.4, 8.6, 2.2], [1, 'hide_hut', 9.8, 8.2, -2.2], [1, 'bone_pile', 7.4, 3.2, 1.8], [1, 'vhar_hide', -7.2, 3.8, 1.2], [1, 'log_pile', 8.2, -4.4, 1.9],
  // And by now it is a camp like any other of theirs, with a road out of it.
  [2, 'vhar_tower', -11, -8.6, 0.8], [2, 'hide_hut', 11.6, -9.6, -0.8], [2, 'hide_hut', -5.6, 14.6, 2.7], [2, 'hide_hut', 6.4, 14.4, -2.7], [2, 'vhar_post', -2.8, 11.6, 0.1], [2, 'vhar_post', 2.9, 11.8, -0.1], [2, 'campfire', -8.2, 12.6], [2, 'vhar_fence', -13.4, 3.6, 1.5], [2, 'vhar_fence', 13.6, 5.2, -1.5], [2, 'vhar_fence', 13.4, -5.6, -1.7],
];
/** Every third hut of the north has snow on it, and there is none here. */
const bare = (kind: StructureKind, seed: number): number => (kind === 'hide_hut' && seed % 3 === 2 ? seed - 1 : seed);
export const gateKey = (place: string): string => `wargate:${place}`;
/** So far from its middle something of it stands, metres. */
export const GATE_REACH = 20;
export function gateCamp(p: Pick<WildDef, 'id' | 'x' | 'z' | 'yaw'>, stage: number): Structure[] {
  const n = Math.max(0, Math.min(GATES.length - 1, stage)), c = cos(p.yaw), s = sin(p.yaw);
  const at = (kind: StructureKind, x: number, z: number, yaw: number, size: number, i: number): Structure => ({ kind, x: p.x + x * c + z * s, z: p.z - x * s + z * c, yaw: p.yaw + yaw, s: size, seed: bare(kind, hashString(`${p.id} gate ${i}`)) });
  return [at(GATES[n]!, 0, 0, 0, 1, 0), ...CAMP.flatMap(([from, kind, x, z, yaw = 0, size = 1], i) => (from <= n ? [at(kind, x, z, yaw, size, i + 1)] : []))];
}
/** What has to make way for it, trees above all. */
export const gateClears = (p: Pick<WildDef, 'x' | 'z'>, stage: number): { x: number; z: number; r: number }[] => [{ x: p.x, z: p.z, r: [13, 15, 19][Math.max(0, Math.min(2, stage))]! }];
/** How it looks: another word, another camp. Null: there is no gate in this kind of trouble. */
export const gateLook = (t: Pick<Trouble, 'kind' | 'stage'>): number | null => (t.kind === 'rift' ? t.stage : null);
