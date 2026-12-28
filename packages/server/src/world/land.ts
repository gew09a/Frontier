import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { AT_HOME, WORLD, bringPlans, createLand, installLand, type Land, type LandMeta } from '@frontier/shared';
import { readPlans } from './realm/plans.ts';

const DIR = new URL(AT_HOME ? '../../../shared/assets/continent/' : `../../../shared/assets/${WORLD.id}/`, import.meta.url);

/** The land of the world that is played here, from its files in shared/assets: the Aldermark's are in `continent`. A quarter of a second. */
export function readLand(dir: URL = DIR): Land {
  const meta = JSON.parse(readFileSync(fileURLToPath(new URL('land.json', dir)), 'utf8')) as LandMeta, blob = readFileSync(fileURLToPath(new URL('land.bin', dir)));
  return createLand(meta, Object.fromEntries(meta.layers.map((l) => [l.name, new Uint8Array(inflateSync(blob.subarray(l.at, l.at + l.bytes)))])));
}
/** Puts it in place of the made-up one. Once, before any zone is opened. */
export function installRealLand(): Land { const land = readLand(); if (AT_HOME) bringPlans(readPlans()); installLand(land); return land; }
