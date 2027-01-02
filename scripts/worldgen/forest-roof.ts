import { writeFileSync } from 'node:fs';
import { crownOf } from '../../packages/client/src/render/frontline/near/forest/crown.ts';

/**
 * Where the crowns of the Giant Forest reach into each other: heaps of leaves in three storeys between the trunks, each at the end of a long bough of the tree that stands nearest, and the few places where the sun comes down out of them as a shaft.
 * In the heart of the forest they hide most of the sky; towards the edges, over the bay, the pass and the land the Vhar have cleared they end. `WORLD=frontline NEAR=1 npx tsx scripts/worldgen/forest-roof.ts`, after sculpt/grove.py and forest-light.ts.
 * Writes packages/client/src/render/frontline/near/forest/roofLaid.ts.
 */
const { contHeight, contRoads } = await import('@frontier/shared'), { farForm, FOREST_SPOTS, FOREST_TREES, NEAR_LANDS, nearArrives, nearAt, settleFrontline } = await import('@frontier/shared/frontline'), { withinArea } = await import('../../packages/shared/src/continent/joined.ts'), { installRealLand, readNeighbor } = await import('../../packages/server/src/world/land.ts');
installRealLand(); settleFrontline(); for (const n of NEAR_LANDS) nearArrives(n.id, readNeighbor(n.id));
const land = NEAR_LANDS.find((n) => n.id === 'forest')!, living = FOREST_TREES.filter((t) => t.shape !== 'stump'), cut = FOREST_TREES.filter((t) => t.shape === 'stump');
const dice = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, ease = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Open country: middle, and how far round it nothing closes. The bay, the giant that was felled, the pass and the two clearings with houses. */
const OPEN: readonly (readonly [x: number, z: number, r: number])[] = [[6270, 4480, 420], [7000, 3720, 190], [6790, 3860, 80], [4620, 3560, 330], [5170, 4600, 90], ...cut.map((t) => [t.x, t.z, 210] as const), ...FOREST_SPOTS.filter((s) => s[3] > 70).map(([x, z, , r]) => [x, z, 0.34 * r] as const)];
const heart = (x: number, z: number): number => OPEN.reduce((m, [a, b, r]) => m * ease(r * 0.8, r * 1.25 + 30, Math.hypot(x - a, z - b)), ease(60, 330, withinArea(land.area, x, z)));

interface Heap { x: number; y: number; z: number; r: number }
const had: Heap[] = living.flatMap((t) => crownOf(farForm(t), false).heaps.map((h) => ({ x: h.x, y: h.y, z: h.z, r: h.r }))), laid = new Map<string, Heap[]>(), added: Heap[] = [];
/** The three storeys: how high, as a share of the way from the ground to the tops, how close together and how broad. */
const STOREYS = [[0.46, 66, 30], [0.64, 62, 33], [0.84, 70, 36]] as const; let n = 0;
STOREYS.forEach(([share, step, wide], k) => {
  for (let x = 4400 + k * 21; x < 7850; x += step) for (let z = 1300 + k * 33; z < 5650; z += step) {
    n++; const X = x + (dice(n) - 0.5) * step * 0.9, Z = z + (dice(n * 3) - 0.5) * step * 0.9, m = heart(X, Z); if (dice(n * 5) > m * 1.05 || nearAt(X, Z)?.id !== 'forest') continue;
    const near = living.map((t) => ({ t, d: Math.hypot(t.x - X, t.z - Z) })).sort((a, b) => a.d - b.d), first = near[0]!; if (first.d > 215 || first.d < 46) continue;
    let w = 0, top = 0; for (const { t, d } of near.slice(0, 4)) { const q = 1 / (d * d + 2000); w += q; top += q * (t.y + t.high); } top /= w; const g = contHeight(X, Z), y = g + Math.max(95, (top - g) * (share + 0.1 * (dice(n * 7) - 0.5))), r = wide * (0.8 + 0.45 * dice(n * 11));
    // Never where leaves are already, nor higher than she is who bears it.
    if (y > first.t.y + first.t.high * 0.97 || had.some((h) => Math.abs(h.y - y) < 42 && Math.hypot(h.x - X, h.z - Z) < 0.62 * (h.r + r)) || added.some((h) => Math.abs(h.y - y) < 36 && Math.hypot(h.x - X, h.z - Z) < 0.66 * (h.r + r))) continue;
    const q = { x: X, y, z: Z, r }; added.push(q); const l = laid.get(first.t.id); if (l) l.push(q); else laid.set(first.t.id, [q]);
  }
});
// Shafts: out of the lowest leaves over a spot, where nothing stands in their way before noon or after it, beside the roads, and far from each other.
const all = [...had, ...added], beams: (readonly [number, number, number, number])[] = [], roads = contRoads().flatMap((r) => r.points).filter((p) => nearAt(p.x, p.z)?.id === 'forest'), low = all.filter((h) => h.r > 21 && h.y - contHeight(h.x, h.z) < 250 && heart(h.x, h.z) > 0.9 && OPEN.every(([x, z, r]) => r < 80 || Math.hypot(h.x - x, h.z - z) > r + 400) && all.filter((o) => Math.hypot(o.x - h.x, o.z - h.z) < 95).length > 11).sort((a, b) => dice(a.x) - dice(b.x));
for (const h of low) {
  const d = roads.reduce((m, p) => Math.min(m, Math.hypot(p.x - h.x, p.z - h.z)), 1e9); if (d > 210 || d < 24 || beams.some((b) => Math.hypot(b[0] - h.x, b[2] - h.z) < 175)) continue;
  const g = contHeight(h.x, h.z); if (living.some((t) => Math.hypot(t.x - h.x, t.z - h.z) < 0.5 * t.thick + 42)) continue; if (all.some((o) => o !== h && o.y < h.y - 12 && o.y > g && Math.hypot(o.x - h.x, o.z - h.z) < 0.5 * o.r + 14)) continue;
  beams.push([h.x, h.y, h.z, Math.min(19, h.r * 0.55)]);
}
const num = (v: readonly number[]): string => `[${v.map((q) => Math.round(q)).join(', ')}]`, rows = [...laid].map(([id, l]) => `  ${id}: [${l.map((h) => num([h.x, h.y, h.z, h.r])).join(', ')}],`);
writeFileSync(new URL('../../packages/client/src/render/frontline/near/forest/roofLaid.ts', import.meta.url), `/** Written by scripts/worldgen/forest-roof.ts. Which heaps of leaves every tree holds out into the room between her and the next: x, height, z, half as broad as it is. */\nexport const ROOF: Readonly<Record<string, readonly (readonly [x: number, y: number, z: number, r: number])[]>> = {\n${rows.join('\n')}\n};\n/** Where the sun comes down as a shaft: the leaves it comes out of, and half its width. */\nexport const BEAMS: readonly (readonly [x: number, y: number, z: number, r: number])[] = [\n  ${beams.map(num).join(', ')},\n];\n`);
console.log(added.length, 'heaps between the crowns,', beams.length, 'shafts');
