import { hypot } from '../../../exact.ts';
import { cellOf, FIELD_M, type Field } from '../field.ts';
import { MESH, RING } from '../tuning.ts';
import type { Net, OutpostDef, Site } from '../types.ts';

/**
 * Where camps lie: on the ground that decides who gets through. Bridges, crossings, passes, the heads of slopes, roads between woods or rocks, the best first, and none near another. Read off the land
 * once and the same for good: the front comes and goes, and whichever of these spots lies just behind it is a camp then (mesh.ts).
 */
export const standing = (p: OutpostDef): number => p.worth + RING.ground[p.lie];
export function keysOf(f: Field, sites: readonly Site[], home: number): number[] {
  const h = sites[home]!, value = new Map<number, number>();
  sites.forEach((s, i) => { if (!s.post || hypot(s.x - h.x, s.z - h.z) < MESH.camp.offHome || sites.some((q, j) => !q.post && j !== home && hypot(q.x - s.x, q.z - s.z) < q.room + MESH.camp.offPlace)) return; value.set(i, standing(s.post) + (s.post.road && isAmbush(f, s) ? MESH.camp.ambush : 0) - uneven(f, s) * MESH.camp.uneven * 10); });
  const out: number[] = []; for (const [i] of [...value].sort((a, b) => b[1] - a[1] || a[0] - b[0])) { const s = sites[i]!; if (out.every((j) => hypot(sites[j]!.x - s.x, sites[j]!.z - s.z) >= MESH.camp.apart)) out.push(i); }
  return out.sort((a, b) => a - b);
}
/** So much of the ground round it is no ground for a camp. */
function uneven(f: Field, s: Site): number { const c = cellOf(f, s.x, s.z); let bad = 0, all = 0; if (c < 0) return 1; for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) { const i = c + r * f.n + q; all++; if (!(f.cost[i]! > 0) || f.deep[i]! > 0.3 || Math.abs(f.height[i]! - f.height[c]!) > 8) bad++; } return bad / all; }
/** Woods or a slope on both sides, across from each other: nobody sees who waits there before he is in the middle of them. */
function isAmbush(f: Field, s: Site): boolean {
  const c = cellOf(f, s.x, s.z); if (c < 0) return false; const hides = (dc: number, dr: number): boolean => [2, 3].some((k) => { const i = c + dr * f.n * k + dc * k; return (f.wood[i] ?? 0) > 0.55 || Math.abs((f.height[i] ?? 0) - f.height[c]!) > FIELD_M * k * 0.4; });
  return ([[1, 0], [1, 1], [0, 1], [-1, 1]] as const).some(([dc, dr]) => hides(dc, dr) && hides(-dc, -dr) && !hides(-dr, dc) && !hides(dr, -dc));
}
const known = new WeakMap<Net, ReadonlySet<number>>();
export function isKey(net: Net, site: number): boolean { let k = known.get(net); if (!k) known.set(net, k = new Set(net.keys)); return k.has(site); }
