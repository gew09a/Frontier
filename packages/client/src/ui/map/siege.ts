import { STAGES, type NodeId, type WireSiege } from '@frontier/shared';
import { div, h, keepFocusOut, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bossText, CUT_OFF, DAY_DONE, driftText, effortOf, effortText, isCutOff, isDayDone, isRunning, nextText, points, REASSURANCE, SPANS, stageName, toneOf, verdict } from '../logic/siege.ts';
import { nameOf } from '../logic/world.ts';
import type { Ui } from '../ui.ts';
import { createWarBar } from '../parts/warBar.ts';

export interface SiegeCard {
  /** Null hides it. `brief` leaves out what only matters when looking at that town. */
  update(s: WireSiege | null, brief: boolean, got: number, dt: number, now: number): void;
}

/** One siege on the map's side panel. Built once and rewritten in place: the bar moves every second. */
export function createSiegeCard(ui: Ui, mount: HTMLElement, choose: (id: NodeId) => void): SiegeCard {
  const el = h('button', 'sc', mount, { type: 'button', tabindex: '-1' });
  keepFocusOut(el);
  let node: NodeId | null = null, id = '', slow = 0;
  el.addEventListener('click', () => { if (node) choose(node); });
  const head = div('sc__head', el);
  div(`sc__art ${iconClass('mk', 'fire')}`, head);
  const name = textOf(div('sc__name', head)), stage = textOf(div('sc__stage', head));
  const bar = createWarBar(el, 'war--map');
  const line = textOf(div('sc__line', el));
  const week = div('sc__week', el);
  const spans = SPANS.map((s) => { const e = div('sc__span', week); e.style.flexGrow = String(s.to - s.from); return { s, fill: div('sc__done', e), look: oneOf(e, 'is-') }; });
  const next = textOf(div('sc__next', el)), drift = textOf(div('sc__drift', el));
  const more = div('sc__more', el), moreShown = shownOf(more);
  const cut = textOf(div('sc__cut', more)), day = textOf(div('sc__day', more));
  const mine = textOf(div('sc__mine', more)), all = textOf(div('sc__all', more)), boss = textOf(div('sc__boss', more));
  const shown = shownOf(el), tone = oneOf(el, 'is-');
  shown(false);
  return {
    update(s, brief, got, dt, now) {
      shown(s !== null);
      if (!s) { id = ''; return; }
      if (s.id !== id) { id = s.id; node = s.node; bar.snap(s.meter); slow = 0; }
      bar.update(s.meter, dt);
      moreShown(!brief);
      if (now < slow) return;
      slow = now + 500;
      const e = effortOf(s);
      tone(s.outcome ?? toneOf(s));
      bar.tone(s.outcome ?? toneOf(s));
      name(isRunning(s) ? `Siege of ${nameOf(s.node)}` : s.outcome === 'defeat' ? `${nameOf(s.node)} has fallen` : s.outcome === 'stalemate' ? `The siege of ${nameOf(s.node)}` : `${nameOf(s.node)} stands`);
      stage(stageName(s));
      line(isRunning(s) ? verdict(s) : s.outcome === 'defeat' ? REASSURANCE : s.outcome === 'stalemate' ? 'The army has gone home. Nobody won' : 'The siege is broken');
      const reach = STAGES[s.stage as keyof typeof STAGES];
      if (reach) bar.band(reach.floor, reach.ceiling); else bar.band(-100, 100);
      cut(ui.g.state.world && isCutOff(s, ui.g.state.world.nodes) ? CUT_OFF : '');
      day(isDayDone(s) ? DAY_DONE : '');
      next(nextText(s, s.nextStageMs === null ? null : s.nextStageMs - (now - got)));
      drift(driftText(s));
      mine(effortText(s));
      all(e.all > 0 ? `Together ${points(e.all)}: fighting ${points(s.contributed.kills)}, quests ${points(s.contributed.quests)}${s.contributed.boss > 0 ? `, the Siegebreaker ${points(s.contributed.boss)}` : ''}` : '');
      boss(s.boss && isRunning(s) ? bossText(s.boss) : '');
      const at = s.days / s.totalDays;
      for (const p of spans) {
        const k = s.outcome ? 1 : Math.max(0, Math.min(1, (at - p.s.from) / (p.s.to - p.s.from)));
        p.fill.style.transform = `scaleX(${k})`;
        p.look(s.stage === p.s.stage ? 'now' : k >= 1 ? 'past' : '');
      }
    },
  };
}
