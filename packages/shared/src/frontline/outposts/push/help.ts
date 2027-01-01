import { waysTo } from '../front.ts';
import { metres, wants, type Round } from '../men.ts';
import { warAt } from '../state.ts';
import type { Giver } from '../mesh/send.ts';
import { PUSH } from './tuning.ts';

/**
 * Who comes to help where we push, when whoever backs that spot has nobody left: a camp on a stretch where it is quiet, the nearest first; then the town behind, then those further off, a few at a time. Each of them gives what it
 * does not need itself just now, and has that many fewer until they come home.
 */
export function helpFor(s: Round, i: number, least: number, town: (k: number) => number): Giver | null {
  const { net, l, o } = s, { order, next, far } = waysTo(net, l, 'theirs', i, metres(s)), from = (k: number, can: number): Giver => { const chain = [k]; for (let q = k; q !== i;) { q = next[q]!; chain.push(q); } return { from: k, chain, can }; };
  for (const k of order) { if (far[k]! > PUSH.help.camp) break; if (k === i || !l.camp[k] || (l.push?.at[k] ?? 0) > PUSH.men.feels) continue; const w = warAt(net, o, k)!; if (w.fight || !l.fed[k]) continue; const can = Math.floor(w.men - wants(s, k).men); if (can >= least) return from(k, can); }
  let first = true; for (const k of order) {
    if (far[k]! > PUSH.help.town) break; const id = net.sites[k]!.id; if (net.sites[k]!.post || k === i) continue; const near = first; first = false; if (!near && o.bands.some((b) => b.home === id && b.job === 'man')) continue;
    const can = Math.min(town(k) - (near && !l.push?.gathers.has(i) ? PUSH.help.holds : 0), near ? Infinity : PUSH.help.afar); if (can >= least) return from(k, can);
  }
  return null;
}
