import { FOOTPRINTS, type Structure, type StructureKind } from '../frontier/layout.ts';
import { hashString } from '../rng.ts';
import { standing } from './install.ts';
import { FRONT_NODES } from './plan.ts';

/**
 * What one knows a place by from the next one: a windmill, a lighthouse, a tower, a very old tree. Which one: `mark` in the list of a land; where: laid.ts, the land was made level for it.
 * They were there before the war and stay whoever wins.
 */
const SIZE: Readonly<Partial<Record<StructureKind, number>>> = { great_horns: 1.7, windmill: 1.7, castle_tower: 2.3, tread_crane: 1.6, broken_tower: 1.3, chapel: 1.15 };
const isKind = (k: string): k is StructureKind => Object.hasOwn(FOOTPRINTS, k);
standing('landmarks', () => {
  const marks = FRONT_NODES.flatMap(({ landmark: m }) => (isKind(m.kind) ? [{ kind: m.kind, x: m.x, z: m.z, yaw: m.yaw }] : []));
  return {
    structures: marks.map((m): Structure => ({ ...m, s: SIZE[m.kind] ?? 1, seed: hashString(`mark ${m.kind}`) })),
    clears: marks.map((m) => { const f = FOOTPRINTS[m.kind], r = f.k === 'circle' ? f.r * (SIZE[m.kind] ?? 1) : f.k === 'box' ? Math.hypot(f.hx, f.hz) * (SIZE[m.kind] ?? 1) : 6; return { x: m.x, z: m.z, r: r + 18 }; }),
  };
});
