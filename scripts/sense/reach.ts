import { writeFileSync } from 'node:fs';
import { FOOTPRINTS, VALE_STRUCTURES, roomOf, type StructureKind } from '@frontier/shared';
import { drawnAs } from '../../packages/client/src/render/env/vale/index.ts';
import { modelOf } from '../../packages/client/src/render/env/vale/sense.ts';
import { KIT, type KitId } from '../../packages/client/src/render/env/kit/structures.ts';

/** How far the models reach between ankle and rider's head, measured and written down for those who lay the land out: `npx tsx scripts/sense/reach.ts`. */
const kinds = (Object.keys(FOOTPRINTS) as StructureKind[]).filter((k) => k in KIT).sort(), rows: string[] = [], house = new Map(VALE_STRUCTURES.filter((s) => roomOf(s)).map((s) => [s.kind, drawnAs(s)]));
const cm = (v: number): string => String(Math.round(v * 100) / 100);
for (const kind of kinds) {
  let x0 = 0, x1 = 0, z0 = 0, z1 = 0; const id = kind === 'field' ? 'grain' : house.get(kind) ?? kind;
  for (let v = 0; v < KIT[id].variants; v++) { const { p, f } = modelOf(`${id}:${v}`); for (let i = 0; i < f.length; i += 3) {
    // Along every edge, so that a long beam counts where it passes and not only where it ends.
    for (let e = 0; e < 3; e++) { const a = f[i + e]! * 3, b = f[i + ((e + 1) % 3)]! * 3, n = Math.max(1, Math.ceil(Math.hypot(p[a]! - p[b]!, p[a + 1]! - p[b + 1]!, p[a + 2]! - p[b + 2]!) / 0.3)); for (let k = 0; k <= n; k++) { const t = k / n, y = p[a + 1]! + (p[b + 1]! - p[a + 1]!) * t; if (y < 0.14 || y > 2.5) continue; const x = p[a]! + (p[b]! - p[a]!) * t, z = p[a + 2]! + (p[b + 2]! - p[a + 2]!) * t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
  } }
  rows.push(`  ${kind}: [${cm(x0)}, ${cm(x1)}, ${cm(z0)}, ${cm(z1)}],`);
}
/** Everything else there is a model of: trees, bushes, stones, what lies about. How far from its middle it reaches, whichever way it is turned. */
const small: string[] = [];
for (const id of (Object.keys(KIT) as KitId[]).filter((k) => !(k in FOOTPRINTS) && !k.includes('.') && !/_in$|_room$|_open$/.test(k)).sort()) {
  let r = 0; for (let v = 0; v < KIT[id].variants; v++) { const { p, f } = modelOf(`${id}:${v}`); for (let i = 0; i < f.length; i++) { const k = f[i]! * 3, y = p[k + 1]!; if (y > 0.14 && y < 2.5) r = Math.max(r, Math.hypot(p[k]!, p[k + 2]!)); } }
  small.push(`${id}: ${cm(r)}`);
}
writeFileSync(new URL('../../packages/shared/src/sense/reach.ts', import.meta.url), `import type { StructureKind } from '../frontier/layout.ts';\n\n/** How far a kind reaches as it is drawn, between ankle and rider's head: left, right, behind, before, in metres at size 1. Measured by scripts/sense/reach.ts; do not edit. */\nexport const REACH: Readonly<Partial<Record<StructureKind, readonly [left: number, right: number, behind: number, before: number]>>> = {\n${rows.join('\n')}\n};\n/** The same for what is no structure, as one number: from its middle, whichever way it is turned. Measured as well. */\nexport const SPREAD: Readonly<Record<string, number>> = {\n  ${small.join(', ').replace(/(.{1,150}), /g, '$1,\n  ')},\n};\n`);
console.log(rows.length, 'kinds'); process.exit(0);
