import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflate, inflateSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { coastFrom, joinNeighbors } from '@frontier/shared/frontline';
import { AT_HOME, WORLD, bringPlans, decodeLand, guessRows, landFrom, installLand, type Land, type LandData, type LandMeta, type NearLines } from '@frontier/shared';
import { readPlans } from './realm/plans.ts';

const unpack = promisify(inflate), nextTurn = (): Promise<void> => new Promise((r) => { setImmediate(r); });
const DIR = new URL(AT_HOME ? '../../../shared/assets/continent/' : `../../../shared/assets/${WORLD.id}/`, import.meta.url);

/** The land of the world that is played here, from its files in shared/assets: the Aldermark's are in `continent`. A quarter of a second. */
export function readLand(dir: URL = DIR, make: (data: LandData) => Land = landFrom): Land {
  const meta = JSON.parse(readFileSync(fileURLToPath(new URL('land.json', dir)), 'utf8')) as LandMeta, blob = readFileSync(fileURLToPath(new URL('land.bin', dir)));
  return make(decodeLand(meta, Object.fromEntries(meta.layers.map((l) => [l.name, new Uint8Array(inflateSync(blob.subarray(l.at, l.at + l.bytes)))]))));
}
const ofNeighbor = (id: string): URL => new URL(`${id}/`, DIR);
/** A neighbor of the coast (shared frontline/near) at once: a fifth of a second in which nobody else is served. Only for somebody who already stands there. */
export const readNeighbor = (id: string): Land => readLand(ofNeighbor(id));
/** The same with the reading and unpacking beside the game; what is left for this thread is below what a step may take. */
export async function fetchNeighbor(id: string): Promise<Land> {
  const dir = ofNeighbor(id), [text, blob] = await Promise.all([readFile(fileURLToPath(new URL('land.json', dir)), 'utf8'), readFile(fileURLToPath(new URL('land.bin', dir)))]), meta = JSON.parse(text) as LandMeta;
  const layers = await Promise.all(meta.layers.map(async (l) => [l.name, new Uint8Array(await unpack(blob.subarray(l.at, l.at + l.bytes)))] as const));
  // The heights are most of it: some hundred rows at a time, and in between everybody else has his turn.
  const all = Object.fromEntries(layers), raw = all.height!, n = meta.layers.find((l) => l.name === 'height')!.n!, heights = new Uint16Array(n * n); for (let r = 0; r < n; r += 200) { guessRows(raw, n, heights, r, Math.min(n, r + 200)); await nextTurn(); }
  const data = decodeLand(meta, all, heights); await nextTurn(); return landFrom(data);
}
/** Puts it in place of the made-up one. Once, before any zone is opened. */
export function installRealLand(): Land { const land = joinNeighbors(readLand(DIR, coastFrom), (id) => JSON.parse(readFileSync(fileURLToPath(new URL(`${id}/lines.json`, DIR)), 'utf8')) as NearLines); if (AT_HOME) bringPlans(readPlans()); installLand(land); return land; }
