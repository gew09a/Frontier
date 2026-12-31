import type { NodeId } from '../../types.ts';
import { waysTo, weightOf } from '../front.ts';
import { coming, metres, openTo, packs, setOut, surplus, wants, type Round } from '../men.ts';
import { siteNo } from '../net.ts';
import { answerAt } from '../pace.ts';
import { roundFrom } from '../ring.ts';
import { warAt } from '../state.ts';
import { MEN, MESH, POST } from '../tuning.ts';
import { backingOf } from './mesh.ts';
import { chainTo } from './spread.ts';
import { grownBy } from './want.ts';

/** Who of theirs goes where in quiet times: from the camp to its small nodes, from the town to its camps, along the line, and home again. */
/** A way as setOut reads it: after each site the next one. */
export const nextOf = (chain: readonly number[]): Readonly<Record<number, number>> => { const out: Record<number, number> = {}; for (let k = 0; k + 1 < chain.length; k++) out[chain[k]!] = chain[k + 1]!; return out; };
export interface Giver { readonly from: number; /** From him to where they are wanted, both included. */ readonly chain: readonly number[]; readonly can: number }
/** So many can leave a camp or a place: for a watch at a fire, or to fight. */
export function canGive(s: Round, k: number, fight: boolean): number {
  const w = warAt(s.net, s.o, k), q = MESH.camp; if (!w) { const id = s.net.sites[k]!.id as NodeId; return Math.floor(s.p.spare(id, fight || s.urgent?.has(id))); }
  return w.fight ? 0 : Math.floor(w.men - (fight ? q.keeps : Math.max(q.keeps, wants(s, k).men * q.share)));
}
/** Who backs a spot, theirs or beside theirs, and can send at least so many: of two who do, the nearer one. */
export function giverFor(s: Round, i: number, least: number, fight: boolean): Giver | null {
  const { net, l } = s, { by } = backingOf(net, s.o, l), doors = l.side[i] === 'theirs' ? [i] : net.near[i]!.filter((j) => l.side[j] === 'theirs' && by.from[j]! >= 0).sort((a, b) => by.far[a]! - by.far[b]! || a - b), asked = new Set<number>();
  for (const j of doors) { const k = by.from[j]!; if (k < 0 || asked.has(k)) continue; asked.add(k); const can = canGive(s, k, fight); if (can >= least) return { from: k, chain: j === i ? chainTo(by, i) : [...chainTo(by, j), i], can }; }
  return null;
}
/** The nearest town, or the next one, that has somebody for a camp. */
function townFor(s: Round, i: number, least: number): Giver | null {
  const { net, l, o } = s, { town } = backingOf(net, o, l), k = town.from[i]!; if (k < 0 || town.far[i]! > MESH.camp.town) return null; const can = canGive(s, k, false); if (can >= least) return { from: k, chain: chainTo(town, i), can };
  const { order, next, far } = waysTo(net, l, 'theirs', i, metres(s)); for (const j of order) { if (j === k || net.sites[j]!.post || far[j]! > MESH.camp.town * 1.3) continue; const n = canGive(s, j, false); if (n < least) continue; const chain = [j]; for (let q = j; q !== i;) { q = next[q]!; chain.push(q); } return { from: j, chain, can: n }; }
  return null;
}
/** So many failures and nobody looks any further this time. */
const TRIES = 10;
export function sendTheirs(s: Round): void {
  const { net, o, l, now } = s, b = backingOf(net, o, l), list: { i: number; men: number; v: number }[] = [], idle: number[] = [];
  net.sites.forEach((q, i) => {
    const w = warAt(net, o, i); if (!w) return; if (l.side[i] !== 'theirs') { if (openTo(s, i, w, 'theirs')) list.push({ i, men: MEN.least, v: weightOf(net, o, l, i, 0) }); return; }
    if (l.camp[i]) w.camp ??= now; else if (w.built < 1) delete w.camp; const want = wants(s, i).men; if (w.men > want + 0.5) { w.idle ??= now; idle.push(i); } else delete w.idle;
    if (!l.fed[i]) return; const lost = l.camp[i] ? b.town.far[i]! > MESH.camp.town : l.front[i] && b.by.from[i]! < 0; if (lost) { w.dry ??= now; return; } delete w.dry;
    const lack = Math.round(want - w.men - (w.lent ?? 0) - coming(o, q.id, 'theirs')); if (lack > 0) list.push({ i, men: lack, v: weightOf(net, o, l, i, want) + (l.camp[i] ? 6 : 0) });
  });
  list.sort((x, y) => y.v - x.v || x.i - y.i); let sent = 0, failed = 0, about = o.bands.filter((q) => q.side === 'theirs' && q.job === 'man').length; const most = MEN.about.theirs + s.alarm * 3 + 2 * Math.max(0, ...Object.values(s.ans).map((a) => a.more));
  for (const { i, men } of list) {
    if (sent >= MEN.atOnce || about >= most || failed >= TRIES) break; const least = Math.min(men, MEN.least), g = l.camp[i] ? townFor(s, i, least) : giverFor(s, i, least, false); if (!g) { failed++; continue; }
    const n = Math.min(men, g.can, l.camp[i] ? MESH.camp.party : MESH.node.party); setOut(s, 'theirs', 'man', g.from, nextOf(g.chain), i, n, packs(s, g.from, n)); sent++; about++;
  }
  if (sent) return;
  // Whoever is wanted nowhere goes back to his camp, or to the town.
  let home = 0; for (const i of idle) {
    const w = warAt(net, o, i)!; if (home >= 3 || w.idle === undefined || now - w.idle < POST.stays * 3 || !l.fed[i]) continue; const n = Math.floor(surplus(s, i)); if (n < 1) continue; const via = !l.camp[i] && b.by.from[i]! >= 0 && b.by.from[i] !== i ? b.by : b.town; if (via.from[i]! < 0) continue;
    const chain = chainTo(via, i).reverse(); if (chain.length > 1) { setOut(s, 'theirs', 'home', i, nextOf(chain), chain.at(-1)!, n); home++; }
  }
}
/** Along the line and back, out of the camp that has none about it. */
export function patrolTheirs(s: Round): void {
  const { net, o, l, now } = s, q = MESH.patrol; if (now < (o.roundAt ?? 0)) return; const g = grownBy(o), rim = net.sites.reduce((m, p, i) => m + (p.post && l.side[i] === 'theirs' && l.front[i] && l.fed[i] ? 1 : 0), 0), on = o.bands.filter((b) => b.job === 'round'); if (on.length >= Math.min(q.most, Math.ceil((rim / q.per) * g.patrols))) return;
  const at = on.map((b) => net.sites[siteNo(net, b.via[0] ?? b.from)]!), b = backingOf(net, o, l), far = (i: number): number => at.reduce((m, p) => Math.min(m, Math.abs(p.x - net.sites[i]!.x) + Math.abs(p.z - net.sites[i]!.z)), 1e6);
  const camps = net.sites.map((_, i) => i).filter((i) => l.camp[i] && l.fed[i]).sort((x, y) => far(y) - far(x) || x - y);
  for (const k of camps) {
    const w = warAt(net, o, k)!, men = Math.min(q.mostMen, Math.round(q.men * g.camp * Math.sqrt(answerAt(net, s.ans, k).men))); if (w.fight || w.men - men < q.keeps) continue;
    // To the nearest of its nodes in front, and on from there.
    let first = l.front[k] ? k : -1; if (first < 0) b.by.from.forEach((f, i) => { if (f === k && i !== k && l.front[i] && (first < 0 || b.by.far[i]! < b.by.far[first]!)) first = i; }); if (first < 0) continue;
    const chain = [...chainTo(b.by, first), ...roundFrom(net, l, first)]; if (chain.length < 4) continue; setOut(s, 'theirs', 'round', k, nextOf(chain), chain.at(-1)!, men); o.roundAt = now + q.every; return;
  }
}
