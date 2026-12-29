import { cos, sin } from '../../exact.ts';
import { contRoadDistance, contSites, contSlope } from '../../continent/index.ts';
import type { Structure, StructureKind } from '../../frontier/layout.ts';
import { depthAt } from '../../realm/ground.ts';
import { hashString } from '../../rng.ts';
import type { FrontPlan, NodeId } from '../types.ts';
import { roundsOf } from './rounds.ts';

/**
 * What lies about where people work out in the country, and the fires on the rises from which they look over it: theirs as long as the ground is theirs, ours afterwards.
 * Follows from who has the place, like all of it. One list a place, for feet and for the picture.
 */
type Piece = readonly [kind: StructureKind, x: number, z: number, yaw?: number, s?: number];
const THEIRS: Readonly<Record<'gang' | 'watch', readonly (readonly Piece[])[]>> = {
  gang: [
    [['felled', 0.3, -0.4], ['felled', 7.5, 4.6, 1.2], ['felled', -7.6, 3.4, 2.6, 1.15], ['log_pile', 5.6, -5.2, 0.4], ['log_pile', 8.4, -3.4, 0.5], ['chop_block', -5.4, -3], ['vhar_post', -8.4, -5, 0.6]],
    [['pelt_rack', 5.4, 3.8, 0.7], ['pelt_rack', 7.6, 1.2, 1], ['vhar_hide', -6, 4.2, -0.6], ['bone_pile', 0.2, 0.3], ['war_tent', -5.8, -5.6, 0.8, 0.85], ['vhar_post', 7.4, -5.4, -0.4]],
    [['dug_pit', 0, 0], ['rubble', 5.6, 3.6], ['rubble', -6.4, 2.6, 1.2, 0.8], ['cart', 6.8, -4.4, 0.9], ['vhar_post', -7.2, -5, 0.3], ['sack_heap', 4.8, -6.4]],
  ],
  watch: [[['campfire', 0, 0], ['vhar_mast', -5, -3.6, 0.4], ['war_tent', 5.4, -4.2, -0.7, 0.9], ['log_pile', 4.6, 3.4, 1]]],
};
const OURS: typeof THEIRS = {
  gang: [
    [['felled', 0.3, -0.4], ['felled', 7.5, 4.6, 1.2], ['log_pile', 5.6, -5.2, 0.4], ['log_pile', 8.4, -3.4, 0.5], ['log_pile', 7.4, -7.2, 0.4], ['cart', -6.2, -4.2, 0.7]],
    [['fence', -7, 7, 0], ['fence', -3, 7.2, 0], ['fence', 1, 7.1, 0], ['fence', 5, 7, 0], ['haystack', -6.8, 3], ['trough', 6.6, 3.6, 1.2]],
    [['signpost', 4.4, 2.6], ['crates', 5.4, -3.4], ['cart', -6.4, -3.6, 1.1], ['log_pile', 6.6, 4.8, 0.3]],
  ],
  watch: [[['campfire', 0, 0], ['banner', -3.2, -2.4], ['tent', 4.6, -3.8, -0.7]]],
};
export interface SpotThings { readonly structures: readonly Structure[]; readonly clears: readonly { x: number; z: number; r: number }[] }
let land: unknown = null; const made = new Map<string, SpotThings>();
export function spotsOf(plan: FrontPlan, id: NodeId, side: 'ours' | 'theirs'): SpotThings {
  if (land !== contSites()) { land = contSites(); made.clear(); } const key = `${id} ${side}`; let o = made.get(key); if (o) return o;
  const structures: Structure[] = [], clears: { x: number; z: number; r: number }[] = [];
  for (const r of roundsOf(plan, id)) {
    if (r.kind !== 'gang' && r.kind !== 'watch') continue; const p = r.path[0]!, n = Number(/\d+$/.exec(r.id)?.[0] ?? 0), list = (side === 'ours' ? OURS : THEIRS)[r.kind], a = (hashString(r.id) % 628) / 100, c = cos(a), s = sin(a); clears.push({ x: p.x, z: p.z, r: 9 });
    list[n % list.length]!.forEach(([kind, x, z, yaw = 0, size = 1], i) => { const X = p.x + x * c + z * s, Z = p.z - x * s + z * c; if (depthAt(X, Z) > 0.2 || contSlope(X, Z, 2) > 0.6 || contRoadDistance(X, Z) < 3) return; structures.push({ kind, x: Math.round(X * 100) / 100, z: Math.round(Z * 100) / 100, yaw: a + yaw, s: size, seed: hashString(`${r.id} ${i}`) }); });
  }
  made.set(key, o = { structures, clears }); return o;
}
