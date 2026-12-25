import { FOOTPRINTS, type StructureKind } from '@frontier/shared';
import { styledId } from '../kit/city/index.ts';
import { STYLES } from '../kit/city/culture.ts';
import { KIT, OPENED, type KitId } from '../kit/structures.ts';
import { modelOf } from '../vale/sense.ts';

/** The kinds that have a model of their own. */
export const coverKinds = (): StructureKind[] => (Object.keys(FOOTPRINTS) as StructureKind[]).filter((k) => k in KIT).sort();
/** What a kind covers on the ground, from the grass up to a rider's head, in the widest manner any country builds it: left, right, behind, before, at size 1. Written down by scripts/sense/cover.ts for shared/sense, which keeps things apart by it. `plain`: only in the manner it was first drawn, which takes a tenth of the time. */
export function coverOf(kind: StructureKind, plain = false): [left: number, right: number, behind: number, before: number] {
  const open = OPENED[kind]?.[0], looks = new Set<string>([kind, ...(open ? [open] : []), ...(plain ? [] : Object.keys(STYLES)).flatMap((c) => [styledId(kind, c as never), ...(open ? [styledId(open as never, c as never)] : [])])].filter((k) => k in KIT)); if (kind === 'field') { looks.clear(); looks.add('grain'); }
  let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  // Every edge, cut off at an ankle and over a rider's head: what is left reaches farthest at one of its ends.
  const LOW = 0.03, HIGH = 2.6, take = (x: number, z: number): void => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; };
  for (const id of looks) for (let v = 0; v < KIT[id as KitId].variants; v++) { const { p, f } = modelOf(`${id}:${v}`); for (let i = 0; i < f.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = f[i + e]! * 3, b = f[i + ((e + 1) % 3)]! * 3, ya = p[a + 1]!, dy = p[b + 1]! - ya; let t0 = 0, t1 = 1;
    if (Math.abs(dy) < 1e-6) { if (ya < LOW || ya > HIGH) continue; } else { const u = (LOW - ya) / dy, w = (HIGH - ya) / dy; t0 = Math.max(0, Math.min(u, w)); t1 = Math.min(1, Math.max(u, w)); if (t0 > t1) continue; }
    const dx = p[b]! - p[a]!, dz = p[b + 2]! - p[a + 2]!; take(p[a]! + dx * t0, p[a + 2]! + dz * t0); take(p[a]! + dx * t1, p[a + 2]! + dz * t1);
  } }
  return [x0, x1, z0, z1];
}
