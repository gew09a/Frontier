import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readLand } from '../packages/server/src/world/land.ts';
const [dir, out, ...wins] = process.argv.slice(2), land = readLand(pathToFileURL(dir + '/'));
for (const w of wins) { const [name, x0, z0, step, n] = w.split(',') as [string, string, string, string, string], N = +n, m = N * N, o = { height: new Float32Array(m), waterKind: new Uint8Array(m), waterLevel: new Float32Array(m), biomeIds: new Uint8Array(3 * m), biomeWeights: new Float32Array(3 * m), road: new Float32Array(m) };
  land.sampleGrid(+x0, +z0, +step, N, o); writeFileSync(`${out}/${name}.bin`, Buffer.concat([Buffer.from(o.height.buffer), Buffer.from(o.waterLevel.buffer), Buffer.from(o.road.buffer), Buffer.from(o.waterKind.buffer), Buffer.from(o.biomeIds.buffer)])); }
