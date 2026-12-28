import type { Structure } from '../frontier/layout.ts';
import { WONDER_KINDS, type WonderKind, type WonderStructureKind } from '../realm/wonders/kinds.ts';
import { hashString } from '../rng.ts';
import { standing } from './install.ts';
import { FRONT_NODES } from './plan.ts';

/** What one knows a node by from the next one: large things the kit has already, set up where the land was made level for them (laid.ts). They were there before the war and stay whoever wins. */
const SIZE: Readonly<Partial<Record<WonderStructureKind, number>>> = { great_horns: 1.7 };
const isKind = (k: string): k is WonderStructureKind => Object.hasOwn(WONDER_KINDS, k);
standing('landmarks', () => {
  const marks = FRONT_NODES.flatMap(({ landmark: m }) => (isKind(m.kind) ? [{ kind: m.kind, x: m.x, z: m.z, yaw: m.yaw }] : []));
  return {
    structures: marks.map((m): Structure => ({ ...m, s: SIZE[m.kind] ?? 1, seed: hashString(`mark ${m.kind}`) })),
    clears: marks.map((m) => { const f = (WONDER_KINDS[m.kind] as WonderKind).foot, r = f.k === 'circle' ? f.r * (SIZE[m.kind] ?? 1) : f.k === 'box' ? Math.hypot(f.hx, f.hz) : 6; return { x: m.x, z: m.z, r: r + 7 }; }),
  };
});
