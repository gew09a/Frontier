import { writeFileSync } from 'node:fs';
import { coverKinds, coverOf } from '../../packages/client/src/render/env/continent/footroom.ts';

/** Measures what every kind covers on the ground and writes it down for the pass that keeps things apart (sense/tidy.ts): `npx tsx scripts/sense/cover.ts`, whenever models have changed; then raise PLAN_VERSION and bake. */
const rows = coverKinds().map((kind) => `  ${kind}: [${coverOf(kind).map((v) => String(Math.round(v * 100) / 100)).join(', ')}],`);
writeFileSync(new URL('../../packages/shared/src/sense/cover.ts', import.meta.url), `import type { StructureKind } from '../frontier/layout.ts';\n\n/** What a kind covers, from the grass up to a rider's head, in the widest manner any country builds it: left, right, behind, before, in metres at size 1. Measured by scripts/sense/cover.ts; do not edit. */\nexport const COVER: Readonly<Partial<Record<StructureKind, readonly [left: number, right: number, behind: number, before: number]>>> = {\n${rows.join('\n')}\n};\n`);
console.log(rows.length, 'kinds'); process.exit(0);
