import { FRONT_PLAN, cutOffBy, hornAnswers, nodeOf } from '@frontier/shared/frontline';
import { groundHere } from './post.ts';
import { div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { clock, convoyAt, isOurs, nodeName } from './words.ts';

const LOOK_MS = 250, /** Metres from the edge of a place at which one thinks of the horn. */ NEAR_M = 190, ROAD_M = 60;
/** The war horn over the bar: who would come where it would help, and who marches along. */
export function createHornHint(ui: Ui): Part {
  const { state } = ui.g, el = div('horn', ui.layers.dock), shown = shownOf(el), low = flagOf(el, 'is-low');
  shown(false);
  const cap = textOf(div('keycap', el)); div(`horn__art ${iconClass('mk', 'march')}`, el);
  const words = div('horn__words', el), head = textOf(div('horn__head', words)), sub = textOf(div('horn__sub', words));
  let next = 0;
  return {
    update(_dt, now) {
      if (now < next) return;
      next = now + LOOK_MS;
      const { me, front: f, squad: q } = state, left = Math.max(0, q.again - (now - q.at));
      if (!me || !f || me.state === 'dead' || state.zone !== 'continent') { shown(false); return; }
      cap(ui.key('town'));
      if (q.squad) {
        const s = q.squad;
        head(s.home ? 'Your soldiers are returning home' : s.up === 1 && s.of === 1 ? 'One soldier is with you' : `${s.up} of ${s.of} soldiers are with you`);
        sub(s.home ? nodeName(s.from) : s.down ? `${s.down} down: revive ${s.down === 1 ? 'him' : 'them'}` : `${clock(s.left - (now - q.at))} left`);
        low(s.down > 0); shown(true); return;
      }
      low(false);
      // Only where somebody could use them: before a place that is not ours, where one is fought over, or beside a wagon.
      const place = FRONT_PLAN.nodes.some((n) => { const w = f.nodes.get(n.id); return !!w && (!isOurs(w) || !!w.fight) && Math.hypot(n.x - me.x, n.z - me.z) < n.r + NEAR_M; }), road = !place && f.convoys.some((c) => { if (!c.beset && !c.hostile) return false; const p = convoyAt(f, c, now); return Math.hypot(p.x - me.x, p.z - me.z) < ROAD_M; });
      const who = (place || road) && !(groundHere(me.x, me.z)?.cut ?? cutOffBy(FRONT_PLAN, (id) => f.nodes.get(id), me.x, me.z)) ? hornAnswers(FRONT_PLAN, (id) => { const n = f.nodes.get(id); return n && { ...n, ring: nodeOf(FRONT_PLAN, id).ring }; }, me.x, me.z) : null;
      if (!who) { shown(false); return; }
      head(left > 0 ? `War horn ready in ${clock(left)}` : 'Blow the war horn'); sub(`Calls ${who.men} soldiers from ${nodeName(who.node)}`);
      shown(true);
    },
  };
}
