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
/** A round thing has no corners: it fills less of its box. */
const full = new Map<string, number>(), area = (r: readonly (readonly [number, number])[]): number => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]!; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const cm = (v: number): string => String(Math.round(v * 100) / 100), rows: string[] = [];
for (const kind of (Object.keys(FOOTPRINTS) as StructureKind[]).filter((k) => k in KIT && STANDS[k] !== 'grown').sort()) {
  const b = was.get(kind) ?? [0, 0, 0, 0];
  for (let v = 0; v < KIT[kind as KitId].variants; v++) for (const { ring } of feetOf(KIT[kind as KitId].build(v, 0))) for (const [x, z] of ring) { b[0] = Math.min(b[0]!, x); b[1] = Math.max(b[1]!, x); b[2] = Math.min(b[2]!, z); b[3] = Math.max(b[3]!, z); }
  const box = (b[1]! - b[0]!) * (b[3]! - b[2]!) || 1; for (let v = 0; v < KIT[kind as KitId].variants; v++) { const f = feetOf(KIT[kind as KitId].build(v, 0)), pts = f.flatMap((q) => q.ring); full.set(kind, Math.max(full.get(kind) ?? 0, ...pts.map(([x, z]) => Math.hypot((x - (b[0]! + b[1]!) / 2) / ((b[1]! - b[0]!) / 2 || 1), (z - (b[2]! + b[3]!) / 2) / ((b[3]! - b[2]!) / 2 || 1))), area(f[0]?.ring ?? []) / box > 0.95 ? 1.4 : 0)); }
  if (b.some((q) => q !== 0)) rows.push(`  ${kind}: [${b.map(cm).join(', ')}],`);
}
writeFileSync(to, `import type { StructureKind } from '../frontier/layout.ts';\n\n/** How far a kind reaches where it touches the ground, in both worlds: left, right, behind, before, in metres at size one. What is not here hangs. Written by scripts/sense/base.ts. */\nexport const BASE: Readonly<Partial<Record<StructureKind, readonly [number, number, number, number]>>> = {\n${rows.join('\n')}\n};\n/** Those that have no corners. */\nexport const ROUND: ReadonlySet<string> = new Set([${[...full].filter(([, r]) => r < 1.13).map(([k]) => `'${k}'`).join(', ')}]);\n`);
console.log(rows.length, 'kinds'); process.exit(0);
