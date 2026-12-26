import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { FOOTPRINTS, STANDS, type StructureKind } from '@frontier/shared';
import { feetOf } from '../../packages/client/src/render/env/kit/base.ts';
import { KIT, type KitId } from '../../packages/client/src/render/env/kit/structures.ts';

/**
 * How far everything reaches where it touches the ground, measured on the models and written down for those who set it there:
 *   npx tsx scripts/sense/base.ts && npx tsx --import ./packages/client/test/rich.setup.ts scripts/sense/base.ts --also
 * The second line adds the other world (materials/way.ts), so that a thing stands well in both.
 */
const to = new URL('../../packages/shared/src/sense/base.ts', import.meta.url), also = process.argv.includes('--also') && existsSync(to), was = new Map<string, number[]>();
if (also) for (const m of readFileSync(to, 'utf8').matchAll(/^ {2}(\w+): \[([^\]]*)\]/gm)) was.set(m[1]!, m[2]!.split(',').map(Number));
const cm = (v: number): string => String(Math.round(v * 100) / 100), rows: string[] = [];
for (const kind of (Object.keys(FOOTPRINTS) as StructureKind[]).filter((k) => k in KIT && STANDS[k] !== 'grown').sort()) {
  const b = was.get(kind) ?? [0, 0, 0, 0];
  for (let v = 0; v < KIT[kind as KitId].variants; v++) for (const { ring } of feetOf(KIT[kind as KitId].build(v, 0))) for (const [x, z] of ring) { b[0] = Math.min(b[0]!, x); b[1] = Math.max(b[1]!, x); b[2] = Math.min(b[2]!, z); b[3] = Math.max(b[3]!, z); }
  if (b.some((q) => q !== 0)) rows.push(`  ${kind}: [${b.map(cm).join(', ')}],`);
}
writeFileSync(to, `import type { StructureKind } from '../frontier/layout.ts';\n\n/** How far a kind reaches where it touches the ground, in both worlds: left, right, behind, before, in metres at size one. What is not here hangs. Written by scripts/sense/base.ts. */\nexport const BASE: Readonly<Partial<Record<StructureKind, readonly [number, number, number, number]>>> = {\n${rows.join('\n')}\n};\n`);
console.log(rows.length, 'kinds'); process.exit(0);
