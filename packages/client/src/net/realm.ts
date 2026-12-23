import type { BakedPlan } from '@frontier/shared';

/** One file per region, written by scripts/realm/bake.ts. Whichever are there are taken along. */
const FILES = import.meta.glob<string>('../../../shared/assets/realm/*.json', { query: '?url', import: 'default', eager: true });

/** Where everything in the regions stands. Works in a Web Worker. One that cannot be fetched is no misfortune: it is worked out here, which takes a second. */
export async function fetchPlans(): Promise<BakedPlan[]> {
  const got = await Promise.all(Object.values(FILES).map(async (url) => { try { const r = await fetch(url); return r.ok ? await r.json() as BakedPlan : null; } catch { return null; } }));
  return got.filter((p) => p !== null);
}
