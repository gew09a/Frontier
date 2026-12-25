import { nodeName, nodesNear, type CraftNode } from '@frontier/shared/crafts';
import { craftStore } from '../../game/craftStore.ts';
import { div, placeOf, shownOf } from '../dom.ts';
import { goodIcon } from '../icons/index.ts';
import { plateFade } from '../logic/plates.ts';
import { gatherWants } from '../logic/crafts.ts';
import type { Part, Ui } from '../ui.ts';

/**
 * A picture and a name over what there is to take, once one is near enough to walk over: from further off the stone itself has to say
 * it. Whoever has been sent for some sees that kind from across the field, with a golden rim. What I have emptied says nothing.
 */
const MOST = 6, NEAR_M = 13, FAR_M = 18, SENT_M = 42, LOOK_MS = 250, HIGH: Readonly<Record<string, number>> = { metal: 1.75, timber: 1.35, fibre: 1.45, herb: 1.1, hide: 1 };

export function createVeins(ui: Ui): Part {
  const { state } = ui.g, layer = div('veins', ui.layers.world), at = { x: 0, y: 0, depth: 0 };
  const marks = Array.from({ length: MOST }, () => { const el = div('vein', layer), pic = div('vein__pic', el), name = div('vein__name', el); el.hidden = true; return { el, pic, name, shown: shownOf(el), place: placeOf(el), of: '', alpha: '' }; });
  let near: { n: CraftNode; far: number }[] = [], nextLook = 0;
  return {
    update(_dt, now) {
      const me = state.me;
      if (now >= nextLook) {
        nextLook = now + LOOK_MS;
        const sent = gatherWants(state.tales);
        near = !me || !state.zone ? [] : nodesNear(state.zone, me.x, me.z, sent.size ? SENT_M : FAR_M).flatMap((n) => { const far = sent.has(n.material.id) ? SENT_M : FAR_M; return Math.hypot(n.x - me.x, n.z - me.z) < far && craftStore.grown(n.id, now) ? [{ n, far }] : []; })
          .sort((a, b) => Math.hypot(a.n.x - me.x, a.n.z - me.z) - Math.hypot(b.n.x - me.x, b.n.z - me.z)).slice(0, MOST);
      }
      const quiet = !me || me.state === 'dead' || state.cast !== null || state.self?.combat === true;
      marks.forEach((m, i) => {
        const o = quiet ? undefined : near[i], y = o ? ui.g.groundHeight(o.n.x, o.n.z) + (HIGH[o.n.material.family] ?? 1.3) * o.n.size : 0;
        const fade = o ? plateFade(Math.hypot(o.n.x - me!.x, o.n.z - me!.z), o.far === SENT_M ? SENT_M - 8 : NEAR_M, o.far) : 0;
        const on = !!o && fade > 0 && ui.g.project(o.n.x, y, o.n.z, at) && at.x > 0 && at.y > 0 && at.x < ui.w * ui.scale && at.y < ui.h * ui.scale;
        m.shown(on);
        if (!on || !o) return;
        if (m.of !== o.n.id) { m.of = o.n.id; m.pic.className = `vein__pic ${goodIcon(o.n.material.id)}`; m.name.textContent = nodeName(o.n); }
        m.el.classList.toggle('is-wanted', o.far === SENT_M);
        const a = String(Math.round(fade * 20) / 20); if (a !== m.alpha) m.el.style.opacity = m.alpha = a;
        m.place(at.x / ui.scale, at.y / ui.scale);
      });
    },
  };
}
