import { writeFileSync } from 'node:fs';

/**
 * Where the sun comes down through the crowns of the Giant Forest: clearings wherever no crown reaches, and single holes beside the roads and between the trunks. `WORLD=frontline NEAR=1 npx tsx scripts/worldgen/forest-light.ts`, after
 * sculpt/grove.py. Writes packages/shared/src/frontline/near/sights/forestSpots.ts; the page reads it (client/src/render/frontline/near/forest/light.ts).
 */
const { contHeight, contRoads } = await import('@frontier/shared'), { FOREST_TREES, NEAR_LANDS, nearArrives, nearAt, settleFrontline } = await import('@frontier/shared/frontline'), { installRealLand, readNeighbor } = await import('../../packages/server/src/world/land.ts');
installRealLand(); settleFrontline(); for (const n of NEAR_LANDS) nearArrives(n.id, readNeighbor(n.id));
const SHAFTS = 160, dice = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const trees = FOREST_TREES.filter((t) => t.shape !== 'stump'), out: { x: number; z: number; r: number; shaft: boolean }[] = [];
/** Metres to the nearest crown: a little less broad than she is, for her hem is thin. */
const open = (x: number, z: number): number => trees.reduce((m, t) => Math.min(m, Math.hypot(x - t.x, z - t.z) - t.high * 0.36), 1e9);
const holes: { x: number; z: number; r: number }[] = []; for (let x = 4500; x <= 7900; x += 40) for (let z = 1300; z <= 5600; z += 40) { const r = open(x, z); if (r > 15 && r < 330 && nearAt(x, z)?.id === 'forest') holes.push({ x, z, r: Math.min(190, r + 30) }); }
holes.sort((a, b) => b.r - a.r); for (const h of holes) if (!out.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < 0.62 * (o.r + h.r))) out.push({ ...h, shaft: false });
// Only under a crown: a shaft that comes out of the open sky is none.
const free = (x: number, z: number): boolean => nearAt(x, z)?.id === 'forest' && open(x, z) < 2 && trees.every((t) => Math.hypot(x - t.x, z - t.z) > 0.95 * t.thick) && !out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.shaft ? 66 : 0.7 * o.r)); let n = 0;
for (const road of contRoads()) for (let i = 8; i < road.points.length - 8; i += 15) { const p = road.points[i]!; if (nearAt(p.x, p.z)?.id !== 'forest') continue; n++; const a = dice(n * 3.1) * 6.283, d = 6 + 26 * dice(n * 5.3), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (free(x, z)) out.push({ x, z, r: 7.5 + 7.5 * dice(n * 7.7), shaft: true }); }
for (let i = 0; i < 1500 && out.filter((o) => o.shaft).length < SHAFTS; i++) { const t = trees[i % trees.length]!, a = dice(i * 1.7 + 3) * 6.283, d = 68 + 62 * dice(i * 2.9), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (free(x, z) && contHeight(x, z) > 1) out.push({ x, z, r: 8 + 9 * dice(i * 4.1), shaft: true }); }
const rows = out.map((s) => `[${[s.x, s.z, contHeight(s.x, s.z), s.r].map((v) => Math.round(v * 10) / 10).join(', ')}, ${s.shaft ? 1 : 0}]`), lines: string[] = []; for (let i = 0; i < rows.length; i += 8) lines.push(`  ${rows.slice(i, i + 8).join(', ')},`);
writeFileSync(new URL('../../packages/shared/src/frontline/near/sights/forestSpots.ts', import.meta.url), `/** Written by scripts/worldgen/forest-light.ts: where the sun comes down between the crowns. Of each spot x, z, the ground there, half as wide as it is, and whether it is a shaft (1) or a clearing (0). */\nexport const FOREST_SPOTS: readonly (readonly [x: number, z: number, y: number, r: number, shaft: number])[] = [\n${lines.join('\n')}\n];\n`);
console.log(out.filter((o) => o.shaft).length, 'shafts,', out.filter((o) => !o.shaft).length, 'clearings');
