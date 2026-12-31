import { AT_HOME, NEAR_SHOWN, bringPlans, createLand, installLand, planKey, settleRealm, type Land, type LandMeta } from '@frontier/shared';
import { settleFrontline } from '@frontier/shared/frontline';
import binUrl from '../../../shared/assets/continent/land.bin?url';
import metaUrl from '../../../shared/assets/continent/land.json?url';
import frontBin from '../../../shared/assets/frontline/land.bin?url';
import { fetchPlans } from './realm.ts';
import frontMeta from '../../../shared/assets/frontline/land.json?url';
/** The land files of the zones round the coast, by their addresses: none is fetched before somebody looks at it. */
const NEAR = import.meta.glob<string>('../../../shared/assets/frontline/{eastwood,moors,westcape,southcape}/land.*', { query: '?url', import: 'default', eager: true });
const near = (file: string): string | null => (NEAR_SHOWN ? NEAR[`../../../shared/assets/frontline/${NEAR_SHOWN}/${file}`] ?? null : null);

async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}

/** The land of this page's world over the wire. No DOM: works in a Web Worker, which then has a land of its own. */
export async function fetchLand(): Promise<Land> {
  const get = async (url: string): Promise<Response> => { const r = await fetch(url); if (!r.ok) throw new Error(`the land could not be fetched: ${r.status}`); return r; };
  const [meta, blob] = await Promise.all([get(AT_HOME ? metaUrl : near('land.json') ?? frontMeta).then((r) => r.json() as Promise<LandMeta>), get(AT_HOME ? binUrl : near('land.bin') ?? frontBin).then((r) => r.arrayBuffer())]);
  const layers = await Promise.all(meta.layers.map(async (l) => [l.name, await inflate(new Uint8Array(blob, l.at, l.bytes))] as const));
  return createLand(meta, Object.fromEntries(layers));
}

let coming: Promise<Land> | null = null;
/** Fetches it once, with everything people have put on it, in place of the made-up one. Tried again after a failure. */
export function ensureLand(): Promise<Land> {
  if (!AT_HOME) return coming ??= fetchLand().then((l) => { installLand(l); if (!NEAR_SHOWN) settleFrontline(); return l; }).catch((e: unknown) => { coming = null; throw e; });
  return coming ??= Promise.all([fetchLand(), fetchPlans()]).then(([l, plans]) => {
    bringPlans(plans); installLand(l);
    const old = plans.filter((p) => p.key !== planKey(p.region)).map((p) => p.region);
    if (old.length > 0) console.warn(`These countries are worked out here, because their plans do not hold: ${old.join(', ')}`);
    settleRealm(); return l;
  }).catch((e: unknown) => { coming = null; throw e; });
}
