import { printOfLand, printOfTowns } from '@frontier/shared';
import { ensureLand } from '../net/land.ts';

/**
 * ?mode=print: what this browser makes of all towns, the lie of the land and what grows there, a fingerprint each, for scripts/realm/same.mjs, which holds
 * them against what the server makes of them.
 */
export async function printScene(): Promise<void> {
  await ensureLand(); const t0 = performance.now(), towns = printOfTowns(), ms = Math.round(performance.now() - t0), all = { ...towns, ...printOfLand() };
  (window as unknown as { __print: unknown }).__print = { all, ms, towns: Object.keys(towns).length };
  const pre = document.createElement('pre'); pre.id = 'print'; pre.textContent = Object.entries(all).map(([k, v]) => `${k} = ${v}`).join('\n'); document.body.append(pre);
}
