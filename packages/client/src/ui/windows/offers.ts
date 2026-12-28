import { INVENTORY_SIZE, NODES, STAGES, type NodeId, type QuestOffer } from '@frontier/shared';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { BAG_FULL } from '../logic/talk.ts';
import { firstOffer, progressText, rewards, statusNow, task, waitText, type OfferStatus } from '../logic/quests.ts';
import { standing } from '../logic/world.ts';
import { DAY_DONE, isCapped, isDayDone, points, pushOf, toneOf, verdict } from '../logic/siege.ts';
import { createWarBar } from '../parts/warBar.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { ANSWER_MS, dressRow, isOver, listRow, markIcon, pageFoot, STATUS_MARK, type Dialog, type ListRow } from './dialog.ts';

/** Talking to an elder. Sits to the side, so whoever creeps up on you stays in view. */
export function createOffersWindow(ui: Ui, tracking: Tracking): Part & Dialog {
  const { state, intents } = ui.g;
  const win = ui.windows.create({ id: 'offers', title: 'Elder', group: 'left', onClose: () => { npc = -1; waiting = null; } });
  const place = div('offers__place', win.body);
  const list = div('offers__list', win.body);
  const page = div('offers__page', win.body);

  let npc = -1, at: NodeId = 'dawnhold';
  let offers: readonly QuestOffer[] = [], got = 0, chosen = 0;
  /** Sent, not answered yet. */
  let waiting: { id: string; until: number; close: boolean } | null = null;
  let second = -1;
  const rows: ListRow[] = [];
  let shownPage = '';
  /** My log has moved on since the elder answered. */
  let logIsNewer = false;

  const statuses = () => offers.map((o) => statusNow(o, state.quests.log, logIsNewer));
  const canAct = (s: OfferStatus) => s === 'available' || s === 'ready';

  const send = (action: 'accept' | 'turnin' | 'abandon', id: string) => {
    if (waiting) return;
    waiting = { id, until: performance.now() + ANSWER_MS, close: action !== 'abandon' };
    if (action === 'abandon') tracking.giveUp(id); else intents.quest(action, id);
    draw();
  };

  const wait = (o: QuestOffer) => waitText((o.waitSec ?? 0) - (performance.now() - got) / 1000);
  const noRoom = (o: QuestOffer): boolean => !!o.def.rewards.item && (state.inv?.bag.length ?? 0) >= INVENTORY_SIZE;
  const mineOf = (o: QuestOffer) => state.quests.log.find((q) => q.def.id === o.def.id);

  const draw = () => {
    const st = statuses();
    list.hidden = offers.length < 2;
    while (rows.length > offers.length) rows.pop()!.el.remove();
    offers.forEach((o, i) => {
      const r = rows[i] ??= listRow(list, i, (k) => { chosen = k; draw(); }), s = st[i]!, mine = mineOf(o);
      dressRow(r, `${o.def.siegeId ? 'is-siege' : ''} is-${s}`, markIcon(o.def.siegeId && s !== 'ready' ? 'seal' : STATUS_MARK[s]!), i === chosen);
      r.name(o.def.name);
      r.note(s === 'level' ? `Level ${o.def.minLevel}` : s === 'cooldown' ? (o.waitSec ? wait(o) : 'Later') : s === 'active' && mine ? progressText(mine) : s === 'ready' ? 'Done' : '');
    });
    const o = offers[chosen], mine = o && mineOf(o);
    const says = o ? [o.def.id, st[chosen], waiting !== null, mine ? progressText(mine) : '', state.quests.log.length, o.waitSec ? wait(o) : '', st[chosen] === 'ready' && noRoom(o)].join('|') : 'none';
    if (says !== shownPage) { shownPage = says; drawPage(st); }
  };

  const drawPage = (st: OfferStatus[]) => {
    page.replaceChildren();
    const o = offers[chosen];
    if (!o) { div('offers__none', page, 'Nothing to do here right now. Come back later, or try the next town.'); return; }
    const s = st[chosen]!, mine = mineOf(o);
    page.classList.toggle('is-siege', !!o.def.siegeId);
    if (o.def.siegeId) div(`offers__seal ${iconClass('mk', 'seal')}`, page);
    div('offers__name', page, o.def.name);
    div('offers__story', page, o.def.text);
    const goal = div('offers__goal', page);
    div(`offers__icon ${iconClass('mk', o.def.objective.t === 'deliver' ? 'crate' : 'goal')}`, goal);
    div('', goal, task(o.def));
    const pay = div('offers__pay', page);
    div('offers__label', pay, 'Reward');
    for (const r of rewards(o.def)) div('offers__coin', pay, r);

    const siege = o.def.siegeId ? state.sieges.find((x) => x.id === o.def.siegeId) : undefined, war = pushOf(o.def, siege?.contributed.today);
    if (war) {
      const box = div('offers__war', page), capped = !!siege && isCapped(siege);
      div('offers__push', box, capped ? `${verdict(siege)}. This still counts toward your reward.` : `Pushes the siege back by up to ${points(war)}`);
      if (siege) {
        const bar = createWarBar(box, 'war--offer'), reach = STAGES[siege.stage as keyof typeof STAGES];
        bar.snap(siege.meter);
        bar.promise(capped ? 0 : war);
        bar.tone(toneOf(siege));
        if (reach) bar.band(reach.floor, reach.ceiling);
        if (!capped && isDayDone(siege)) div('offers__day', box, DAY_DONE);
      }
    }

    const { button, say } = pageFoot(page, waiting !== null);
    if (s === 'available') button('Accept', 'btn--big', 'Enter', () => send('accept', o.def.id));
    else if (s === 'ready') { if (noRoom(o)) say(BAG_FULL).classList.add('is-line'); button('Hand it in', 'btn--big', 'Enter', () => send('turnin', o.def.id)); } else if (s === 'active') { say(mine && progressText(mine) ? `Under way: ${progressText(mine)}.` : 'Under way.'); button('Give up', 'btn--plain', '', () => send('abandon', o.def.id)); } else if (s === 'level') say(`You need to be level ${o.def.minLevel}.`);
    else if (s === 'full') say(`You already carry ${state.quests.log.length} quests. Finish or give up one first.`);
    else say(o.waitSec ? `Needed again ${wait(o)}.` : 'Done for now.');
  };

  const answered = () => {
    const w = waiting;
    waiting = null;
    if (!win.open) return;
    const st = statuses();
    // Nothing left to say yes to: let the player get going.
    if (w?.close && !st.some(canAct)) { ui.windows.toggle('offers', false); return; }
    if (w) chosen = firstOffer(st);
    draw();
  };

  ui.on('local:offers', (ev) => {
    const again = win.open && npc === ev.npc;
    // An answer to accepting, after the window has already closed itself: do not open it again.
    if (!again && performance.now() < quietUntil && ev.npc === lastNpc) return;
    npc = lastNpc = ev.npc; at = ev.node; offers = ev.quests; got = performance.now(); logIsNewer = false;
    const node = state.world?.nodes.get(at);
    win.setTitle(state.entities.get(npc)?.name ?? 'Elder');
    place.textContent = node ? `${NODES[at].name}, ${standing(node)}` : NODES[at].name;
    if (!again) { chosen = firstOffer(statuses()); waiting = null; ui.windows.toggle('offers', true); draw(); } else if (waiting) answered(); else { chosen = Math.min(chosen, Math.max(0, offers.length - 1)); draw(); }
  });
  let lastNpc = -1, quietUntil = 0;
  ui.on('local:quests', () => { logIsNewer = true; if (waiting) { quietUntil = performance.now() + 1500; answered(); } else if (win.open) draw(); });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error' && waiting) { waiting = null; draw(); } });

  return {
    get open() { return win.open; },
    pick(n) { if (n < 1 || n > offers.length) return false; chosen = n - 1; draw(); return true; },
    act() {
      const o = offers[chosen], s = statuses()[chosen];
      if (o && s && canAct(s)) send(s === 'ready' ? 'turnin' : 'accept', o.def.id);
    },
    update(_dt, now) {
      if (!win.open) return;
      if (isOver(ui, npc)) { ui.windows.toggle('offers', false); return; }
      if (waiting && now > waiting.until) { waiting = null; draw(); }
      // Waiting times count down in front of you.
      const s = Math.floor(now / 1000);
      if (s !== second) { second = s; if (offers.some((o) => o.waitSec)) draw(); }
    },
  };
}
