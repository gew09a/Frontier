import { FRONT_PLAN, cutOffBy, groundOf, holds, nodeOf, type NodeId, type Phase, type Phases } from '@frontier/shared/frontline';
import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { frontRuns, type Run } from './theatre.ts';

const LOOK_MS = 300, FULL_MS = 9000;
/** Behind their line one is cut off, and has to know it: large when one crosses it, then small for as long as one is there. */
export function createBehind(ui: Ui, parent: HTMLElement): Part {
  const { state } = ui.g, el = div('behind', parent), shown = shownOf(el), small = flagOf(el, 'is-small'), back = flagOf(el, 'is-back'), head = textOf(div('behind__head', el)), sub = textOf(div('behind__sub', el));
  shown(false); let next = 0, until = 0, was: boolean | null = null, on = false, last: NodeId | null = null;
  const show = (v: boolean, now: number): void => { on = v; shown(v); if (v) { until = now + FULL_MS; small(false); if (!ui.calm) animate(el, [{ opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1 }], 260); } };
  return {
    update(_dt, now) {
      if (now < next) return; next = now + LOOK_MS;
      const { me, front: f } = state; if (!me || !f || state.zone !== 'continent') { if (on) show(false, now); was = null; return; }
      const of: Phases = (id) => f.nodes.get(id), id = groundOf(FRONT_PLAN, me.x, me.z), cut = cutOffBy(FRONT_PLAN, of, me.x, me.z);
      // On the sea, or on a mountain nobody owns, it stays as it was.
      if (id !== null && cut !== was) {
        if (cut) { head('Behind the lines'); sub(`The ground of ${nodeOf(FRONT_PLAN, id).name}. Whoever falls here wakes on our side. No horn, no wagon, and they will come looking.`); back(false); show(true, now); }
        else if (was) { const taken = id === last && holds(of(id)); head(taken ? 'This ground is ours' : 'Back through the line'); sub(taken ? 'Whoever of theirs is still about is on his way out.' : 'Our own can hear you again.'); back(true); show(true, now); }
        was = cut;
      }
      if (id !== null) last = id;
      if (on && now > until) { if (was) small(true); else show(false, now); }
    },
  };
}
/** What of the front comes within `m` metres of there: for the round map. */
export function frontNear(runs: readonly Run[], x: number, z: number, m: number): Run[] {
  const out: (readonly [number, number])[][] = [];
  for (const r of runs) { let piece: (readonly [number, number])[] | null = null; r.forEach((p, i) => { const by = (q: readonly [number, number] | undefined): boolean => q !== undefined && Math.abs(q[0] - x) < m && Math.abs(q[1] - z) < m; if (by(p) || by(r[i - 1]) || by(r[i + 1])) { if (!piece) out.push(piece = []); piece.push(p); } else piece = null; }); }
  return out;
}
let runsOf: unknown = null, runs: Run[] = [];
/** Of the war as it stands: worked out again only when a place has changed hands. */
export function runsNow(nodes: ReadonlyMap<NodeId, { readonly phase: Phase; readonly keeping?: true }>): readonly Run[] { if (runsOf !== nodes) { runsOf = nodes; runs = frontRuns((id) => nodes.get(id)); } return runs; }
