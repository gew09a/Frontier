import type { NodeId } from '../types.ts';
import { wants, type Round } from './men.ts';
import { stuffKind } from './first.ts';
import { digsAt } from './push/field.ts';
import { warAt, type OutpostWar } from './state.ts';
import { HEAT, MESH, POST, STRIP, STUFF } from './tuning.ts';
import type { OutpostId, Side } from './types.ts';

/** How many loads stand there, built in. */
export const loadsIn = (built: number): number => { let m = 0; for (let k = 1; k <= 4; k++) m += POST.loads[k as 1] * Math.max(0, Math.min(1, built - k + 1)); return m; };
/**
 * What grows and what is taken apart. At the front an outpost grows with the hands and the timber that are there; without timber nothing is built. Where no enemy is near any more those who
 * sat there pull it down again and load it, and the wagon goes to the next ones in front (men.ts, `haul`). Without anybody, or cut off, it only falls apart.
 */
export function grow(s: Round, says: (id: OutpostId, what: 'grown' | 'stripped', stage: number) => void): void {
  const { net, o, l, dt, now, plan } = s, fades = 0.5 ** (dt / HEAT.half);
  for (const n of plan.nodes) { const kind = stuffKind(n), most = STUFF.holds[kind], had = o.stock[n.id] ?? 0; if (had < most) o.stock[n.id as NodeId] = Math.min(most, had + (STUFF.gains[kind] * dt) / 3_600_000); }
  net.sites.forEach((q, i) => {
    const w = warAt(net, o, i); if (!w) return;
    // Nothing is there, and nobody: most of them, all the time.
    if (w.men === 0 && w.built === 0 && w.heat === 0 && !w.trace && !w.ruin && !l.front[i]) { if (w.by) w.rear ??= now; delete w.front; return; }
    if (w.heat > 0) w.heat = w.heat < 0.02 ? 0 : w.heat * fades; if (w.trace && now - w.trace.at > STRIP.trace) delete w.trace;
    if (w.ruin && (w.ruin.built -= dt / STRIP.clears) <= 1) { w.trace = { was: 2, at: now }; delete w.ruin; }
    if (w.by && l.front[i]) { w.front ??= now; delete w.rear; } else if (w.by) { w.rear ??= now; delete w.front; } else { delete w.front; delete w.rear; }
    if (w.fight || w.held || !w.by) return; const was = Math.floor(w.built + 0.001), say = (): void => { const k = Math.floor(w.built + 0.001); if (k !== was) says(q.id as OutpostId, k > was ? 'grown' : 'stripped', k); };
    const want = wants(s, i).stage, top = Math.max(0, Math.ceil(w.built - 0.001) - 1);
    if (!l.fed[i] || (w.men < 1 && w.built > want)) { if (w.built > 0) sink(w, dt / STRIP.falls, 0, now); return say(); }
    if (w.built > want && (!l.front[i] ? now - (w.rear ?? now) >= STRIP.after : true)) { sink(w, Math.min(w.built - want, (dt / STRIP.ms[(top + 1) as 1]) * Math.min(1.5, w.men / STRIP.hands)), STRIP.saves, now); return say(); }
    if (w.built >= want || !l.front[i] && want < 1) return;
    const step = Math.min(4, Math.floor(w.built + 0.001) + 1) as 1; if (w.men < (step > 1 ? 1.5 : 1)) return;
    const camp = l.camp[i]!, costs = POST.loads[step], more = Math.min(want - w.built, step - w.built, (dt / (camp ? MESH.camp.takes : POST.takes)[step]) * (camp && w.heat >= HEAT.hot ? MESH.camp.hot : 1) * (camp ? digsAt(l.push, i, step) : 1) * Math.min(1.3, w.men / (camp ? MESH.camp.men : POST.men[w.by])[step]!), step === 1 ? 1 : w.stuff / costs); if (more <= 0) return;
    w.built = step - (w.built + more) < 1e-6 ? step : w.built + more; w.stuff = Math.max(0, w.stuff - more * costs); delete w.trace; say();
  });
}
/** So much less of it stands there, and so much of that lies there to be loaded. */
function sink(w: OutpostWar, much: number, saves: number, now: number): void {
  const had = loadsIn(w.built); if (w.built >= 1.5 && !w.trace) w.trace = { was: Math.round(w.built), at: now }; if (w.trace) w.trace.at = now;
  w.built = Math.max(0, w.built - much); if (w.built < 1e-6) w.built = 0; w.stuff += (had - loadsIn(w.built)) * saves;
}
/** It changes hands: what the one before has built stays for a while as it is, and nobody of the new ones builds in between. */
export function leaves(w: OutpostWar, by: Side | null): void { const was = w.by ?? w.held?.by; if (was && was !== by && w.built > 1.1) w.ruin = { of: was, built: w.built }; else if (w.ruin && w.ruin.of === by) delete w.ruin; }
/** Something has happened at an outpost: whoever of that side is next to it hears of it, and those behind them. */
export function stir(s: Round, i: number, side: Side, much = 1): void {
  const { net, o } = s, seen = new Set([i]), add = (j: number, v: number): void => { const w = warAt(net, o, j); if (w && w.by === side) w.heat = Math.min(HEAT.most, w.heat + v); };
  const next = (j: number): readonly number[] => net.near[j]!; const row = next(i); for (const j of row) { seen.add(j); add(j, HEAT.next * much); }
  for (const j of row) for (const k of next(j)) if (!seen.has(k)) { seen.add(k); add(k, HEAT.second * much); }
}
