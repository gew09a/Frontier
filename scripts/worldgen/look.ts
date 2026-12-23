/** Writes the ground the game uses to files, for view.py: the whole land every five metres, or a window every `step`.
 *  node --import tsx scripts/worldgen/look.ts <out> [x0 z0 step n] */
import { writeFileSync } from 'node:fs';
import { readLand } from '../../packages/server/src/world/land.ts';

const [out = '/tmp/worldgen-cache/look', ...rest] = process.argv.slice(2), land = readLand();
const jobs: { name: string; x0: number; z0: number; step: number; n: number }[] = [];
if (rest.length) for (let i = 0; i + 4 < rest.length; i += 5) jobs.push({ name: rest[i]!, x0: Number(rest[i + 1]), z0: Number(rest[i + 2]), step: Number(rest[i + 3]), n: Number(rest[i + 4]) });
else jobs.push({ name: 'all', x0: -5120, z0: -5120, step: 5, n: 2049 });
for (const j of jobs) {
  const m = j.n * j.n, height = new Float32Array(m), waterLevel = new Float32Array(m), waterKind = new Uint8Array(m), biomeIds = new Uint8Array(3 * m), biomeWeights = new Float32Array(3 * m), road = new Float32Array(m);
  land.sampleGrid!(j.x0, j.z0, j.step, j.n, { height, waterLevel, waterKind, biomeIds, biomeWeights, road });
  writeFileSync(`${out}-${j.name}.bin`, Buffer.concat([Buffer.from(height.buffer), Buffer.from(waterLevel.buffer), Buffer.from(waterKind.buffer), Buffer.from(biomeIds.buffer), Buffer.from(biomeWeights.buffer), Buffer.from(road.buffer)]));
  writeFileSync(`${out}-${j.name}.json`, JSON.stringify(j));
}
