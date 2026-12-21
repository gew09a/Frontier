import { insideShape, type TelegraphShape } from '@frontier/shared';
import { animate, div, flagOf, shownOf, styleOf, varOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { LOW_AT } from './playerFrame.ts';

interface Danger { id: number; shape: TelegraphShape; x: number; z: number; yaw: number; start: number; end: number }

/**
 * Two things worth telling peripheral vision: "you are nearly dead" (red edges) and "you are
 * standing in it" (the Move! call). Both follow state, so they vanish the moment they stop being true.
 */
export function createScreenEdge(ui: Ui): Part {
  const { state } = ui.g;
  const low = div('edge edge--low', ui.layers.world);
  const hit = div('edge edge--hit', ui.layers.world);
  hit.style.opacity = '0';
  const lowShown = shownOf(low), lowAlpha = styleOf(low, 'opacity');
  lowShown(false);

  const call = div('move', ui.layers.dock);
  div('move__text', call, 'Move!');
  const track = div('move__track', call);
  const left = varOf(div('move__fill', track), '--p', 60);
  const callShown = shownOf(call), urgent = flagOf(call, 'is-urgent');
  callShown(false);
  const zones: Danger[] = [];
  let wasIn = false;

  ui.on('tele', (ev) => {
    const src = state.entities.get(ev.src);
    if (src && !src.hostile) return;
    zones.push({ id: ev.id, shape: ev.shape, x: ev.x, z: ev.z, yaw: ev.yaw, start: ev.start, end: ev.end });
  });
  ui.on('teleStop', (ev) => { const i = zones.findIndex((z) => z.id === ev.id); if (i >= 0) zones.splice(i, 1); });
  ui.on('local:zone', () => { zones.length = 0; });

  ui.on('dmg', (ev) => {
    const me = state.me;
    if (!me || ev.dst !== me.id || ev.amt <= 0 || ui.g.settings.reduceFlashing) return;
    const share = ev.amt / me.maxHp;
    if (share < 0.05) return;
    animate(hit, [{ opacity: Math.min(0.85, 0.2 + share * 2.4) }, { opacity: 0 }], 260 + share * 700);
  });

  return {
    update(_dt, _now, srv) {
      const me = state.me;
      const f = me && me.maxHp > 0 ? me.hp / me.maxHp : 1;
      const danger = f > 0 && f <= LOW_AT;
      lowShown(danger);
      if (danger) {
        const depth = 0.45 + 0.4 * (1 - f / LOW_AT);
        // Beats faster as it gets worse. Steady when flashing is off.
        const beat = ui.calm ? 0.8 : 0.72 + 0.28 * Math.sin((srv / 1000) * (5 + 5 * (1 - f / LOW_AT)));
        lowAlpha((Math.round(depth * beat * 40) / 40).toString());
      }

      let soonest: Danger | null = null;
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i]!;
        if (srv > z.end) { zones.splice(i, 1); continue; }
        if (!me || me.state === 'dead') continue;
        if (insideShape(z.shape, z.x, z.z, z.yaw, me.x, me.z, 0.3) && (!soonest || z.end < soonest.end)) soonest = z;
      }
      callShown(soonest !== null);
      if (soonest) {
        left(Math.max(0, Math.min(1, (soonest.end - srv) / Math.max(1, soonest.end - soonest.start))));
        urgent(soonest.end - srv < 600);
        if (!wasIn && !ui.calm) animate(call, [{ scale: 1.5 }, { scale: 1 }], 140);
      }
      wasIn = soonest !== null;
    },
  };
}
