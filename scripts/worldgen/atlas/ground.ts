/** Writes what the game itself knows of the ground of the second world to files, for zone.py: heights, water, growth, fields, trees, houses.
 *  WORLD=frontline node --import tsx scripts/worldgen/atlas/ground.ts <folder> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { FOOTPRINTS, contRoads, installLand, type StructureKind } from '../../../packages/shared/src/index.ts';
import { FRONT_PLAN, layout, newWar, seenOf, wireNode } from '../../../packages/shared/src/frontline/index.ts';
import { LANDS } from '../../../packages/shared/src/frontline/lands/index.ts';
import { LAID_BRIDGES, LAID_EXITS } from '../../../packages/shared/src/frontline/laid.ts';
import { readLand } from '../../../packages/server/src/world/land.ts';

const out = process.argv[2] ?? '/tmp/atlas-ground', STEP = 2.5, N = 3521, X0 = -4400, Z0 = -4400, B = 32;
mkdirSync(out, { recursive: true });
const land = readLand(); installLand(land);
const save = (name: string, a: ArrayBufferView): void => { writeFileSync(`${out}/${name}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); };
const height = new Float32Array(N * N), wet = new Uint8Array(N * N), growth = new Uint8Array(N * N), blend = new Uint8Array(N * N), share = new Uint8Array(N * N), crop = new Uint8Array(N * N), hedge = new Uint8Array(N * N);
const s = { height: new Float32Array(B * B), waterKind: new Uint8Array(B * B), biomeIds: new Uint8Array(B * B * 3), biomeWeights: new Float32Array(B * B * 3) }, CROPS = ['', 'grass', 'hay', 'corn', 'plough'];
for (let bj = 0; bj < N; bj += B) for (let bi = 0; bi < N; bi += B) {
  land.sampleGrid!(X0 + bi * STEP, Z0 + bj * STEP, STEP, B, s);
  for (let j = 0; j < B && bj + j < N; j++) for (let i = 0; i < B && bi + i < N; i++) {
    const p = (bj + j) * N + bi + i, q = j * B + i;
    height[p] = s.height[q]!; wet[p] = s.waterKind[q]!; growth[p] = s.biomeIds[q * 3]!; blend[p] = s.biomeIds[q * 3 + 1]!; share[p] = Math.round(s.biomeWeights[q * 3]! * 255);
    const f = wet[p] ? null : land.field?.(X0 + (bi + i) * STEP, Z0 + (bj + j) * STEP);
    if (f) { crop[p] = CROPS.indexOf(f.crop) + 5 * Math.floor(f.dice * 40); hedge[p] = Math.min(255, f.edge * 8); }
  }
}
save('height.f32', height); save('wet.u8', wet); save('growth.u8', growth); save('blend.u8', blend); save('share.u8', share); save('crop.u8', crop); save('hedge.u8', hedge);
const R = 20, RN = 441, whose = new Uint8Array(RN * RN), ids = LANDS[0]!.countries.map((c) => c.id);
for (let j = 0; j < RN; j++) for (let i = 0; i < RN; i++) { const r = land.region(X0 + i * R, Z0 + j * R); whose[j * RN + i] = r ? ids.indexOf(r) + 1 : 0; }
save('region.u8', whose);
const trees: number[] = [], rocks: number[] = [], kinds: Record<string, number> = {};
for (let cz = Math.floor(Z0 / 64); cz * 64 < Z0 + N * STEP; cz++) for (let cx = Math.floor(X0 / 64); cx * 64 < X0 + N * STEP; cx++) for (const p of land.scatter(cx, cz)) { kinds[p.kind] = (kinds[p.kind] ?? 0) + 1; if (/rock|boulder|crag|^tor$|menhir/.test(p.kind)) rocks.push(p.x, p.z, p.s); else if (!/^(snag|log|stump|iceblock|coral|seastack)$/.test(p.kind)) trees.push(p.x, p.z, p.h, /pine|fir|spruce|larch/.test(p.kind) ? 1 : 0); }
save('trees.f32', new Float32Array(trees)); save('rocks.f32', new Float32Array(rocks));
const war = newWar(FRONT_PLAN, 0), built: Record<string, [string, number, number, number, number, number][]> = {};
for (const n of FRONT_PLAN.nodes) {
  const seen = seenOf(wireNode(FRONT_PLAN, war, n.id)), l = layout(n, seen.state, seen.more);
  built[n.id] = l.structures.flatMap((q): [string, number, number, number, number, number][] => { const f = FOOTPRINTS[q.kind as StructureKind]; return !f || f.k === 'none' ? [] : [[q.kind, q.x, q.z, q.yaw, (f.k === 'circle' ? f.r : f.hx) * q.s, (f.k === 'circle' ? f.r : f.hz) * q.s]]; });
}
writeFileSync(`${out}/ground.json`, JSON.stringify({ step: STEP, n: N, x0: X0, z0: Z0, hash: land.hash, biomes: land.biomeNames, countries: ids, regions: { step: R, n: RN }, kinds, built, rivers: land.rivers.map((r) => ({ name: r.name, points: r.points.map((p) => [p.x, p.z, p.half]) })), roads: contRoads().map((r) => ({ paved: r.paved, half: r.half, points: r.points.map((p) => [p.x, p.z]) })), bridges: LAID_BRIDGES, exits: LAID_EXITS, places: FRONT_PLAN.nodes.flatMap((q) => (q.ground ?? []).map(([dx, dz, r]) => [q.x + dx, q.z + dz, r * 0.8])) }));
console.log(land.hash, kinds, trees.length / 4, 'trees', land.rivers.length, 'rivers', contRoads().length, 'roads', Object.fromEntries(Object.entries(built).map(([k, v]) => [k, v.length])));
