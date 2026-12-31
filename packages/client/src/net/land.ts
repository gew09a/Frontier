import { AT_HOME, NEAR_SHOWN, bringPlans, decodeLand, installLand, planKey, settleRealm, type Land, type LandMeta } from '@frontier/shared';
import type { LandData } from '@frontier/shared';
import { NEAR_LANDS, coastFrom, joinNeighbors, settleFrontline } from '@frontier/shared/frontline';
import type { NearLines } from '@frontier/shared';
import binUrl from '../../../shared/assets/continent/land.bin?url';
import metaUrl from '../../../shared/assets/continent/land.json?url';
import frontBin from '../../../shared/assets/frontline/land.bin?url';
import { fetchPlans } from './realm.ts';
import frontMeta from '../../../shared/assets/frontline/land.json?url';
/** The zone this page shows alone, on its own metres (preview: `&land=`), or nothing. */
const near = (file: string): string | null => (NEAR_SHOWN ? nearFile(NEAR_SHOWN, file) : null);

async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}

/** The land of this page's world over the wire. No DOM: works in a Web Worker, which then has a land of its own. */
export const fetchLand = async (): Promise<Land> => coastFrom(decodeLand(...await fetchFiles(AT_HOME ? metaUrl : near('land.json') ?? frontMeta, AT_HOME ? binUrl : near('land.bin') ?? frontBin)));
const get = async (url: string): Promise<Response> => { const r = await fetch(url); if (!r.ok) throw new Error(`the land could not be fetched: ${r.status}`); return r; };
async function fetchFiles(metaAt: string, binAt: string): Promise<[LandMeta, Record<string, Uint8Array>]> {
  const [meta, blob] = await Promise.all([get(metaAt).then((r) => r.json() as Promise<LandMeta>), get(binAt).then((r) => r.arrayBuffer())]);
  const layers = await Promise.all(meta.layers.map(async (l) => [l.name, await inflate(new Uint8Array(blob, l.at, l.bytes))] as const));
  return [meta, Object.fromEntries(layers)];
}

// The coast's neighbors (shared frontline/near): their lines come with the coast, some kilobytes each, their ground only when somebody gets near (game/nearLand.ts).
const NEAR_FILES = import.meta.glob<string>('../../../shared/assets/frontline/*/{land.bin,land.json,lines.json}', { query: '?url', import: 'default', eager: true });
const nearFile = (id: string, name: string): string => { const u = NEAR_FILES[`../../../shared/assets/frontline/${id}/${name}`]; if (!u) throw new Error(`${id} has no ${name}`); return u; };
const hashes = new Map<string, string>();
async function withNeighbors(coast: Land): Promise<Land> {
  if (NEAR_LANDS.length === 0) return coast;
  const lines = new Map(await Promise.all(NEAR_LANDS.map(async (n) => [n.id, (await get(nearFile(n.id, 'lines.json')).then((r) => r.json())) as NearLines] as const))); for (const [id, l] of lines) hashes.set(id, l.hash);
  return joinNeighbors(coast, (id) => lines.get(id)!);
}
/** The ground of a neighbor, unpacked: what takes a tenth of a second, so a helper does it and hands it over. `landFrom` makes a land of it in no time. */
export async function fetchNeighbor(id: string): Promise<LandData> {
  const [meta, layers] = await fetchFiles(nearFile(id, 'land.json'), nearFile(id, 'land.bin'));
  if (meta.hash !== hashes.get(id)) throw new Error(`the lines of ${id} were made for another land (scripts/worldgen/near-lines.ts)`);
  return decodeLand(meta, layers);
}

let coming: Promise<Land> | null = null;
/** Fetches it once, with everything people have put on it, in place of the made-up one. Tried again after a failure. */
export function ensureLand(): Promise<Land> {
  if (!AT_HOME) return coming ??= fetchLand().then(withNeighbors).then((l) => { installLand(l); if (!NEAR_SHOWN) settleFrontline(); return l; }).catch((e: unknown) => { coming = null; throw e; });
  return coming ??= Promise.all([fetchLand(), fetchPlans()]).then(([l, plans]) => {
    bringPlans(plans); installLand(l);
    const old = plans.filter((p) => p.key !== planKey(p.region)).map((p) => p.region);
    if (old.length > 0) console.warn(`These countries are worked out here, because their plans do not hold: ${old.join(', ')}`);
    settleRealm(); return l;
  }).catch((e: unknown) => { coming = null; throw e; });
}
