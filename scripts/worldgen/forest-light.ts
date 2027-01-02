import { writeFileSync } from 'node:fs';

/**
 * Where the sun comes down through the crowns of the Giant Forest: the clearings, wherever no crown reaches. (The shafts come out of the leaves: forest-roof.ts.) `WORLD=frontline NEAR=1 npx tsx scripts/worldgen/forest-light.ts`, after
 * sculpt/grove.py. Writes packages/shared/src/frontline/near/sights/forestSpots.ts; the page reads it (client/src/render/frontline/near/forest/light.ts).
 */
const { contHeight } = await import('@frontier/shared'), { FOREST_TREES, NEAR_LANDS, nearArrives, nearAt, settleFrontline } = await import('@frontier/shared/frontline'), { installRealLand, readNeighbor } = await import('../../packages/server/src/world/land.ts');
installRealLand(); settleFrontline(); for (const n of NEAR_LANDS) nearArrives(n.id, readNeighbor(n.id));
const trees = FOREST_TREES.filter((t) => t.shape !== 'stump'), out: { x: number; z: number; r: number }[] = [];
/** Metres to the nearest crown: a little less broad than she is, for her hem is thin. */
const open = (x: number, z: number): number => trees.reduce((m, t) => Math.min(m, Math.hypot(x - t.x, z - t.z) - t.high * 0.36), 1e9);
const holes: { x: number; z: number; r: number }[] = []; for (let x = 4500; x <= 7900; x += 40) for (let z = 1300; z <= 5600; z += 40) { const r = open(x, z); if (r > 15 && r < 330 && nearAt(x, z)?.id === 'forest') holes.push({ x, z, r: Math.min(190, r + 30) }); }
holes.sort((a, b) => b.r - a.r); for (const h of holes) if (!out.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < 0.62 * (o.r + h.r))) out.push(h);
const rows = out.map((s) => `[${[s.x, s.z, contHeight(s.x, s.z), s.r].map((v) => Math.round(v * 10) / 10).join(', ')}]`), lines: string[] = []; for (let i = 0; i < rows.length; i += 8) lines.push(`  ${rows.slice(i, i + 8).join(', ')},`);
writeFileSync(new URL('../../packages/shared/src/frontline/near/sights/forestSpots.ts', import.meta.url), `/** Written by scripts/worldgen/forest-light.ts: where the sun comes down between the crowns. Of each spot x, z, the ground there, and half as wide as it is. */\nexport const FOREST_SPOTS: readonly (readonly [x: number, z: number, y: number, r: number])[] = [\n${lines.join('\n')}\n];\n`);
console.log(out.length, 'clearings');
