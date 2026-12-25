// Builds every model the vale needs in the way that was asked for, without a browser: does anything throw, and how many triangles are they?
(globalThis as unknown as { location: { search: string } }).location = { search: `?look=${process.argv[2] ?? 's'}` };
const { KIT } = await import('../render/env/kit/structures.ts'), { valeKinds } = await import('../render/env/vale/index.ts'), { createMeshBuilder } = await import('../render/materials/geo/index.ts'), { stamp } = await import('../render/env/kit/index.ts');
let near = 0, far = 0; const by: [string, number, number][] = [];
for (const k of valeKinds()) for (let v = 0; v < KIT[k].variants; v++) {
  try { const n = [0, 1].map((d) => { const mb = createMeshBuilder(false); stamp(mb, KIT[k].build(v, d as 0 | 1), { p: [0, 0, 0] }); const g = mb.build(false), P = g.getAttribute('position').array; for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i]!)) throw new Error('NaN'); return mb.triangles; }); near += n[0]!; far += n[1]!; by.push([`${k}:${v}`, n[0]!, n[1]!]); } catch (e) { console.log('BROKEN', k, v, (e as Error).stack?.split('\n').slice(0, 4).join(' | ')); }
}
console.log(process.argv[2], by.length, 'models', near, far, by.sort((a, b) => b[1] - a[1]).slice(0, 12).map((q) => q.join(' ')).join(', '));
process.exit(0);
