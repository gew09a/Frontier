import { STAGES, type WireSiege } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { driftText, effortText, isCapped, isCutOff, isDayDone, mostUrgent, nextText, points, siegeHere, SPANS, stageName, toneOf, verdict } from '../logic/siege.ts';
import { nameOf } from '../logic/world.ts';
import type { Part, Ui } from '../ui.ts';
import type { TopStack } from './topStack.ts';
import { createWarBar } from './warBar.ts';

/** Heights with the gap above, as in css/siege.css. */
const FULL_PX = 118, FIGHT_PX = 80, PILL_PX = 34;
/** Narrower than this, a window at the left would cover the panel. */
const ROOM_W = 1400;
/** Small pushes in quick succession are added up and shown as one. */
const PUSH_MS = 2200;

export interface SiegePart extends Part {
  /** I am in a besieged town: whatever shows here names the place, so the ordinary sign can stay away. */
  readonly here: boolean;
}

/** The siege at the top of the screen: the whole tug of war where it happens, a reminder everywhere else. */
export function createSiege(ui: Ui, mount: HTMLElement, stack: TopStack, bossShown: () => boolean, ending: () => boolean, openMap: () => void): SiegePart {
  const { state } = ui.g;
  const panel = div('siege', mount);
  div('sign__chain', panel); div('sign__chain sign__chain--r', panel);
  const board = div('siege__board', panel);
  const head = div('siege__head', board);
  const name = textOf(div('siege__name', head)), stage = textOf(div('siege__stage', head)), next = textOf(div('siege__next', head));
  const bar = createWarBar(board, 'war--full');
  const push = div('siege__push', head), pushText = textOf(push);
  const week = div('siege__week', board);
  const spans = SPANS.map((s) => { const e = div('siege__span', week); e.style.flexGrow = String(s.to - s.from); return { fill: div('siege__done', e), s, look: oneOf(e, 'is-') }; });
  const foot = div('siege__foot', board);
  const drift = textOf(div('siege__drift', foot)), line = textOf(div('siege__line', foot)), mineEl = div('siege__mine', foot), mine = textOf(mineEl), dayDone = flagOf(mineEl, 'is-done');

  const pill = h('button', 'spill', mount, { type: 'button', tabindex: '-1' });
  keepFocusOut(pill);
  pill.addEventListener('click', openMap);
  div(`spill__art ${iconClass('mk', 'fire')}`, pill);
  const pillName = textOf(div('spill__name', pill));
  const small = createWarBar(pill, 'war--pill');
  const pillStage = textOf(div('spill__stage', pill));

  const panelShown = shownOf(panel), pillShown = shownOf(pill), tone = oneOf(panel, 'is-'), size = oneOf(board, 'in-');
  panelShown(false); pillShown(false);

  let got = 0, shownId = '', pillId = '', was = 0, sum = 0, sumUntil = 0, slow = 0, inside = false;
  ui.on('local:sieges', () => { got = performance.now(); slow = 0; });

  const pushed = (s: WireSiege, now: number) => {
    const d = s.contributed.mine - was;
    was = s.contributed.mine;
    if (d <= 0) return;
    sum = now < sumUntil ? sum + d : d;
    sumUntil = now + PUSH_MS;
    pushText(`${points(sum)} from you`);
    if (!ui.g.settings.reduceFlashing) bar.pulse();
    animate(push, ui.calm ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [{ opacity: 1, scale: 1.3 }, { scale: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], PUSH_MS);
  };

  return {
    get here() { return inside; },
    update(dt, now) {
      const me = state.me;
      const here = state.world && me ? siegeHere(state.sieges, state.currentNode, me.x, me.z) : null;
      // With the boss in front of me his bar takes the room; the war goes on in small.
      const tight = ui.windows.isOpen('bank') || ui.w < ROOM_W && (ui.windows.isOpen('offers') || ui.windows.isOpen('character'));
      const s = here && !bossShown() && !tight && !ending() ? here : null;
      const other = s || ending() ? null : here ?? (state.world ? mostUrgent(state.sieges) : null);
      const fight = !!state.self?.combat;
      inside = here !== null;
      panelShown(s !== null);
      pillShown(other !== null);
      stack.set('siege', s ? (fight ? FIGHT_PX : FULL_PX) : other ? PILL_PX : 0);
      if (s) {
        if (s.id !== shownId) { shownId = s.id; was = s.contributed.mine; bar.snap(s.meter); slow = 0; if (!ui.calm) animate(panel, [{ translate: '0 -90px', opacity: 0 }, { translate: '0 5px', opacity: 1, offset: 0.7 }, { translate: '0 0' }], 340); }
        pushed(s, now);
        bar.update(s.meter, dt);
        size(fight ? 'fight' : '');
        // Only the clock changes between messages, and it is told in minutes.
        if (now >= slow) {
          slow = now + 1000;
          tone(toneOf(s));
          bar.tone(toneOf(s));
          name(`Siege of ${nameOf(s.node)}`);
          stage(isCutOff(s, state.world!.nodes) ? `${stageName(s)}, cut off` : stageName(s));
          const reach = STAGES[s.stage as keyof typeof STAGES];
          if (reach) bar.band(reach.floor, reach.ceiling);
          next(nextText(s, s.nextStageMs === null ? null : s.nextStageMs - (now - got)));
          // At the ceiling the sentence beside it needs the room, and says the more useful thing.
          drift(isCapped(s) ? '' : driftText(s));
          dayDone(isDayDone(s));
          line(verdict(s));
          mine(effortText(s, true));
          for (const { fill, s: sp, look } of spans) {
            const at = s.days / s.totalDays, k = Math.max(0, Math.min(1, (at - sp.from) / (sp.to - sp.from)));
            fill.style.transform = `scaleX(${k})`;
            look(s.stage === sp.stage ? 'now' : k >= 1 ? 'past' : '');
          }
        }
      } else shownId = '';
      if (other) {
        if (other.id !== pillId) { pillId = other.id; small.snap(other.meter); }
        small.update(other.meter, dt);
        small.tone(toneOf(other));
        pillName(nameOf(other.node));
        pillStage(stageName(other));
      } else pillId = '';
    },
  };
}
