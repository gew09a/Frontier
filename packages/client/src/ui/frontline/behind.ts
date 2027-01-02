import { FRONT_PLAN, TRIP_WORDS, nearAt, cutOffBy, groundOf, holds, nodeOf, type NodeId, type Phase, type Phases } from '@frontier/shared/frontline';
import { animate, div, flagOf, shownOf, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { groundHere } from './post.ts';
import { outposts } from '../../game/outpostGround.ts';
import { frontRuns, type Run } from './theatre.ts';

const LOOK_MS = 300, FULL_MS = 9000;
/** Behind their line one is cut off, and has to know it: large when one crosses it, then small for as long as one is there. */
export function createBehind(ui: Ui, parent: HTMLElement): Part {
  const { state } = ui.g, el = div('behind', parent), shown = shownOf(el), small = flagOf(el, 'is-small'), back = flagOf(el, 'is-back'), head = textOf(div('behind__head', el)), sub = textOf(div('behind__sub', el));
  shown(false); let next = 0, until = 0, was: boolean | null = null, on = false, last: NodeId | null = null, abroad: string | undefined, place = '', toll = false;
  const show = (v: boolean, now: number): void => { on = v; shown(v); if (v) { until = now + FULL_MS; small(false); if (!ui.calm) animate(el, [{ opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1 }], 260); } };
  /** What it may cost is said once a trip: the server knows when one begins. */
  const say = (text: string): void => { place = text; sub(toll ? `${text} ${TRIP_WORDS.over}`.trim() : text); };
  ui.on('local:trip', () => { toll = true; if (on && was) { say(place); until = performance.now() + FULL_MS; small(false); } else { head('Behind enemy lines'); say(''); back(false); show(true, performance.now()); } });
  return {
    update(_dt, now) {
      if (now < next) return; next = now + LOOK_MS;
      const { me, front: f } = state; if (!me || !f || state.zone !== 'continent') { if (on) show(false, now); was = null; return; }
      const of: Phases = (id) => f.nodes.get(id), id = groundOf(FRONT_PLAN, me.x, me.z), here = groundHere(me.x, me.z), cut = here ? here.cut : cutOffBy(FRONT_PLAN, of, me.x, me.z);
      // Over the border of the coast: nobody's outposts, no siege camps, no horn. One is told so once, and on the way back where one is again.
      const land = nearAt(me.x, me.z); if (land?.id !== abroad) { abroad = land?.id; if (land) { head(land.name); say('Vhar land, far behind their lines. The front doesn\'t reach this far.'); back(false); show(true, now); was = true; } else was = null; }
      // On the sea, or on a mountain nobody owns, it stays as it was.
      if (id !== null && cut !== was) {
        if (cut) { head('Behind enemy lines'); say(`${nodeOf(FRONT_PLAN, id).name}. The war horn doesn't work here.`); back(false); show(true, now); }
        else if (was) { const taken = here ? here.side === 'ours' && id === last : id === last && holds(of(id)); head(taken ? 'Area secured' : 'You are back in friendly territory'); sub(''); back(true); show(true, now); }
        was = cut;
      }
      if (id !== null) last = id;
      if (on && now > until) { toll = false; if (was) small(true); else show(false, now); }
    },
  };
}
/** What of the front comes within `m` metres of there: for the round map. */
export function frontNear(runs: readonly Run[], x: number, z: number, m: number): Run[] {
  const out: (readonly [number, number])[][] = [];
  for (const r of runs) { let piece: (readonly [number, number])[] | null = null; r.forEach((p, i) => { const by = (q: readonly [number, number] | undefined): boolean => q !== undefined && Math.abs(q[0] - x) < m && Math.abs(q[1] - z) < m; if (by(p) || by(r[i - 1]) || by(r[i + 1])) { if (!piece) out.push(piece = []); piece.push(p); } else piece = null; }); }
  return out;
}
let runsOf: unknown = null, runsAt = -1, runs: Run[] = [];
/** Of the war as it stands: worked out again only when a place has changed hands. */
export function runsNow(nodes: ReadonlyMap<NodeId, { readonly phase: Phase; readonly keeping?: true }>): readonly Run[] { if (runsOf !== nodes || runsAt !== outposts.version) { runsOf = nodes; runsAt = outposts.version; runs = frontRuns((id) => nodes.get(id)); } return runs; }
