import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { bringPlans, createLand, installLand, type Land, type LandMeta } from '@frontier/shared';
import { readPlans } from './realm/plans.ts';

const DIR = new URL('../../../shared/assets/continent/', import.meta.url);

/** The Aldermark from the files in shared/assets/continent. A quarter of a second. */
export function readLand(dir: URL = DIR): Land {
  const meta = JSON.parse(readFileSync(fileURLToPath(new URL('land.json', dir)), 'utf8')) as LandMeta, blob = readFileSync(fileURLToPath(new URL('land.bin', dir)));
  return createLand(meta, Object.fromEntries(meta.layers.map((l) => [l.name, new Uint8Array(inflateSync(blob.subarray(l.at, l.at + l.bytes)))])));
}
/** Puts it in place of the made-up one. Once, before any zone is opened. */
export function installRealLand(): Land { const land = readLand(); bringPlans(readPlans()); installLand(land); return land; }
