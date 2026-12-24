import { FOOTPRINTS, type StructureKind } from '@frontier/shared';
import { styledId } from '../kit/city/index.ts';
import { STYLES } from '../kit/city/culture.ts';
import { KIT, OPENED, type KitId } from '../kit/structures.ts';
import { modelOf } from '../vale/sense.ts';

/** The kinds that have a model of their own. */
export const coverKinds = (): StructureKind[] => (Object.keys(FOOTPRINTS) as StructureKind[]).filter((k) => k in KIT).sort();
/** What a kind covers on the ground, from the grass up to a rider's head, in the widest manner any country builds it: left, right, behind, before, at size 1. Written down by scripts/sense/cover.ts for shared/sense, which keeps things apart by it. */
export function coverOf(kind: StructureKind): [left: number, right: number, behind: number, before: number] {
  const open = OPENED[kind]?.[0], looks = new Set<string>([kind, ...(open ? [open] : []), ...Object.keys(STYLES).flatMap((c) => [styledId(kind, c as never), ...(open ? [styledId(open as never, c as never)] : [])])].filter((k) => k in KIT)); if (kind === 'field') { looks.clear(); looks.add('grain'); }
  let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  for (const id of looks) for (let v = 0; v < KIT[id as KitId].variants; v++) { const { p, f } = modelOf(`${id}:${v}`); for (let i = 0; i < f.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = f[i + e]! * 3, b = f[i + ((e + 1) % 3)]! * 3, n = Math.max(1, Math.ceil(Math.hypot(p[a]! - p[b]!, p[a + 1]! - p[b + 1]!, p[a + 2]! - p[b + 2]!) / 0.3));
    for (let k = 0; k <= n; k++) { const t = k / n, y = p[a + 1]! + (p[b + 1]! - p[a + 1]!) * t; if (y < 0.03 || y > 2.6) continue; const x = p[a]! + (p[b]! - p[a]!) * t, z = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  } }
  return [x0, x1, z0, z1];
}
