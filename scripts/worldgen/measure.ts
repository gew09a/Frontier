import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Lays the land out for measure.py: npx tsx scripts/worldgen/measure.ts <out> [tree]. Heights, water and countries every four metres, places as text. */
const [out, tree = new URL('../..', import.meta.url).pathname] = process.argv.slice(2), at = (p: string): string => pathToFileURL(`${tree}/${p}`).href;
const { readLand } = await import(at('packages/server/src/world/land.ts')) as { readLand(): import('../../packages/shared/src/continent/api.ts').Land };
const land = readLand(), N = 2561, height = new Float32Array(N * N), waterLevel = new Float32Array(N * N), waterKind = new Uint8Array(N * N), region = new Uint8Array(N * N), names: string[] = [''];
land.sampleGrid!(-5120, -5120, 4, N, { height, waterLevel, waterKind });
for (let i = 0; i < N * N; i++) { const r = land.region((i % N) * 4 - 5120, Math.floor(i / N) * 4 - 5120); if (r) { let k = names.indexOf(r); if (k < 0) k = names.push(r) - 1; region[i] = k; } }
writeFileSync(`${out}.h`, new Uint8Array(height.buffer)); writeFileSync(`${out}.l`, new Uint8Array(waterLevel.buffer)); writeFileSync(`${out}.k`, waterKind); writeFileSync(`${out}.r`, region);
writeFileSync(`${out}.json`, JSON.stringify({ names, sites: land.sites }));
