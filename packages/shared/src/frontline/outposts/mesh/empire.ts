import { landOf, type LandId } from '../../types.ts';
import { setOut, type Round } from '../men.ts';
import { MESH, STUFF } from '../tuning.ts';
import { placeBefore } from '../ask.ts';
import { stuffKind } from '../first.ts';
import { backingOf, gatesOf } from './mesh.ts';
import { nextOf } from './send.ts';
import { chainTo, spread } from './spread.ts';
import { grownBy } from './want.ts';

/** What comes from further inland: columns on the roads out of the zone, each to whichever place is short of men. Whoever has the ground at every gate keeps all of it out. */
const HOUR = 3_600_000, /** An empty timber yard counts as so many missing men. */ TIMBER = 25;
export function tendEmpire(s: Round, ms: number, online: number): void {
  const { net, o, l, p, plan } = s, q = MESH.empire; if (online > 0) o.age = (o.age ?? 0) + ms; const due = (o.due ??= {}), grown = grownBy(o), b = backingOf(net, o, l);
  for (const [land, a] of Object.entries(s.ans) as [LandId, (typeof s.ans)[string]][]) {
    const rate = a.fresh + grown.fresh, men = Math.max(q.column[0], Math.min(q.column[1], Math.round(rate / 12))); due[land] = Math.min(men * 3, (due[land] ?? 0) + (rate * ms) / HOUR); if (due[land] < men) continue;
    const gates = gatesOf(net).filter((i) => l.side[i] === 'theirs' && landOf(placeBefore(plan, net.sites[i]!.post!)) === land); if (!gates.length) continue;
    const short = plan.nodes.filter((d) => landOf(d.id) === land && d.ring > 0 && p.side(d.id) === 'theirs' && !b.shut.has(d.id)).map((d) => ({ i: net.sites.findIndex((x) => x.id === d.id), n: p.lack?.(d.id) ?? 0, wood: 1 - (o.stock[d.id] ?? 0) / STUFF.holds[stuffKind(d)] })).filter((x) => x.n >= men / 2).sort((x, y) => y.n + y.wood * TIMBER - x.n - x.wood * TIMBER || x.i - y.i);
    const way = spread(net, gates, (j) => l.side[j] === 'theirs', 1e6), to = short.find((x) => way.from[x.i]! >= 0); if (!to) continue; due[land] -= men; fromAfar(s, chainTo(way, to.i), men, q.load);
  }
}
/** They are nobody's men before: they come through the gate. */
function fromAfar(s: Round, chain: readonly number[], men: number, load: number): void { const w = s.o.posts[s.net.sites[chain[0]!]!.id as `o${number}`]!, had = { men: w.men, stuff: w.stuff }; w.men += men; w.stuff += load; setOut(s, 'theirs', 'haul', chain[0]!, nextOf(chain), chain.at(-1)!, men, load); Object.assign(w, had); }
