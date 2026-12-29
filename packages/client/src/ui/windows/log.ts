import { AT_HOME, CLASSES, GOODS, MAX_ACTIVE_TALES, roomTaken, PEOPLE, PLACES, enderOf, regionAt, taleGifts } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { consider } from '../logic/levels.ts';
import { groupsOf, levelOfTask, placeOfQuest } from '../logic/log.ts';
import { objective, progressText, rewards } from '../logic/quests.ts';
import { drawLesson } from '../frontline/lesson.ts';
import { countText, gainWords, isErrand, lastWay, openLine } from '../logic/tales.ts';
import { canSeek, seekLine } from '../logic/seek.ts';
import { paragraphs } from '../logic/talk.ts';
import { MOST_TRACKED } from '../logic/tracked.ts';
import { coinRow } from '../parts/coins.ts';
import type { Task, Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { drawGoals } from './goals.ts';
import { createGoodCell } from './goods.ts';
import { createItemCell, drawDiff } from './items.ts';

/** L: everything I have promised anybody, country by country, and beside it what it was about. */
export function createLogWindow(ui: Ui, tracking: Tracking, openMap: () => void): Part {
  const { state } = ui.g;
  let stale = true, chosen: string | null = null, pressed = false, pins: readonly string[] | null = null, followed: Task | null = null;
  const win = ui.windows.create({ id: 'log', title: 'Quests', modal: true, group: 'all', onOpen: () => { stale = true; chosen = tracking.followed?.id ?? chosen; } });
  const body = div('log', win.body), left = div('log__left', body), page = div('log__page talk__page', body);
  const calls = div('log__calls', left), list = div('log__list', left), foot = div('log__count', left), count = textOf(foot);

  const all = (): readonly Task[] => [...tracking.tasks, ...tracking.elsewhere].filter((t) => !(t.kind === 'tale' && t.asks));
  const choose = (id: string): void => { chosen = id; stale = true; };

  /** Who is looking for company: whoever goes to one of them is with him at once. */
  const drawCalls = (): void => {
    const mine = new Set([state.me?.id, ...(state.party?.members.map((m) => m.id) ?? [])]), others = state.seekers.filter((s) => !mine.has(s.id)).slice(0, 6);
    calls.replaceChildren();
    if (!others.length) return;
    h('h3', 'mp__h', calls, { text: 'Looking for others' });
    for (const s of others) {
      const row = div('log__call', calls), b = h('button', 'btn btn--plain', row, { type: 'button', text: 'Join' });
      row.prepend(div('log__who', undefined, `${s.name}, ${CLASSES[s.classId].name}`), div('log__what', undefined, seekLine(s)));
      keepFocusOut(b); b.disabled = state.party !== null;
      b.addEventListener('click', () => { b.disabled = true; ui.g.intents.party({ k: 'join', id: s.id }); });
    }
  };

  const drawList = (tasks: readonly Task[]): void => {
    const level = state.me?.level ?? 1, me = state.me, was = list.scrollTop;
    list.replaceChildren();
    for (const g of groupsOf(tasks, state.zone, me && state.zone === 'continent' ? regionAt(me.x, me.z) : null)) {
      h('h3', 'mp__h', list, { text: g.name });
      for (const t of g.tasks) {
        const b = h('button', `mp__row log__row ${t.id === chosen ? 'is-followed' : ''}`, list, { type: 'button' });
        keepFocusOut(b);
        div(`mp__icon ${iconClass('mk', t.ready ? 'ready' : tracking.followed === t ? 'goal' : 'active')}`, b);
        div('mp__name', b, t.name);
        div('log__state', b, t.ready && !(t.kind === 'tale' && isErrand(t.d)) ? 'Done' : t.kind === 'tale' ? countText(openLine(t.t, t.d)) : progressText(t.q));
        div(`log__level con-${consider(levelOfTask(t), level)}`, b, AT_HOME ? String(levelOfTask(t)) : '');
        const eye = h('button', `log__pin ${tracking.pinned.includes(t.id) ? 'is-on' : ''}`, list, { type: 'button', 'aria-label': tracking.pinned.includes(t.id) ? `Take ${t.name} off the screen` : `Keep ${t.name} on the screen`, 'aria-pressed': String(tracking.pinned.includes(t.id)) });
        keepFocusOut(eye);
        div('', eye);
        ui.tips.attach(eye, (into) => { div('', into, tracking.pinned.includes(t.id) ? 'Stands at the edge of the screen' : `Put it at the edge of the screen. There is room for ${MOST_TRACKED}`); return true; }, 'right');
        b.addEventListener('click', () => choose(t.id));
        eye.addEventListener('click', () => tracking.pin(t.id, !tracking.pinned.includes(t.id)));
      }
    }
    list.scrollTop = was;
  };

  const drawPage = (t: Task | undefined): void => {
    page.replaceChildren();
    if (!t) { div('log__none', page, 'You have given nobody your word yet. People with a golden mark over their head are waiting to be asked.'); return; }
    const level = state.me?.level ?? 1, c = state.classId ?? 'warrior', scroll = div('talk__scroll', page);
    div('offers__name', scroll, t.name);
    const from = t.kind === 'tale' ? `${PEOPLE[t.d.giver].name}, ${PLACES[PEOPLE[t.d.giver].area].name}` : placeOfQuest(t);
    div('log__from', scroll, AT_HOME ? `${from}  ·  Level ${levelOfTask(t)}` : from);
    const story = div('offers__story', scroll);
    if (t.kind === 'tale') {
      for (const x of [...paragraphs(t.d.text), ...paragraphs(t.d.calls ?? '')]) div('', story, x);
      if (t.ready && !isErrand(t.d)) {
        const row = div('offers__goal is-done', div('talk__goals', scroll)), who = PEOPLE[enderOf(t.d, c)];
        div(`offers__icon ${iconClass('mk', 'ready')}`, row);
        const x = div('talk__goal', row);
        div('', x, lastWay(t.d, c)); div('talk__where', x, PLACES[who.area].name);
      } else drawGoals(scroll, t.d, t.t.parts, c, level);
      const pay = div('offers__pay', scroll), gear = taleGifts(t.d, c), goods = Object.entries(t.d.rewards.goods ?? {}).filter(([id]) => GOODS[id]);
      div('offers__label', pay, 'Reward');
      if (AT_HOME) div('offers__coin', pay, gainWords(t.d.rewards.xp)); else drawLesson(ui, pay, t.d);
      if (t.d.rewards.coins) coinRow(pay, t.d.rewards.coins, 'offers__coin');
      if (gear.length > 1) div('offers__label', scroll, 'And one of these');
      if (gear.length || goods.length) {
        const gifts = div('talk__gifts log__gifts', scroll);
        for (const i of gear) { const box = div('talk__gear', gifts); box.dataset.rarity = i.rarity; createItemCell(ui, box, null, 'right', () => '').set(i); const x = div('', box); div('loot__name', x, i.name); drawDiff(div('', x), ui, i); }
        for (const [id, n] of goods) createGoodCell(ui, gifts, 'right', () => '').set(GOODS[id]!, n);
      }
    } else {
      div('', story, t.q.def.text);
      const row = div('offers__goal', div('talk__goals', scroll));
      div(`offers__icon ${iconClass('mk', t.ready ? 'ready' : 'goal')}`, row);
      div('talk__goal', row, objective(t.q, state.quests.carrying, state.world?.nodes));
      if (progressText(t.q)) div('talk__count', row, progressText(t.q));
      const pay = div('offers__pay', scroll);
      div('offers__label', pay, 'Reward');
      for (const r of rewards(t.q.def)) div('offers__coin', pay, r);
    }

    const row = div('offers__foot log__foot', page), here = tracking.tasks.includes(t);
    const button = (text: string, cls: string, fn: () => void): HTMLButtonElement => { const b = h('button', `btn ${cls}`, row, { type: 'button', text }); keepFocusOut(b); b.addEventListener('click', fn); return b; };
    if (here && tracking.followed !== t) button('Follow this one', '', () => { tracking.follow(t.id); stale = true; });
    else div('offers__say', row, here ? 'The arrow points the way.' : 'Not in this country.');
    if (here) button('Map', 'btn--plain', () => { tracking.follow(t.id); openMap(); });
    if (t.kind === 'tale' && !t.ready && canSeek(t.d) && (!state.party || state.party.leading)) {
      const looks = state.seekers.some((s) => s.id === state.me?.id && s.tale === t.id);
      button(looks ? 'Stop looking' : 'Look for others', looks ? 'btn--plain' : 'btn--go', () => ui.g.intents.party({ k: 'seek', tale: looks ? null : t.id }));
    }
    const drop = button('Give up', 'btn--plain', () => { if (drop.dataset.sure) { tracking.giveUp(t.id); drop.disabled = true; } else { drop.dataset.sure = '1'; drop.textContent = 'Really give up?'; drop.className = 'btn btn--bad'; } });
  };

  // A button must not be swapped under a finger that is on it.
  win.body.addEventListener('pointerdown', () => { pressed = true; const off = new AbortController(); for (const up of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(up, () => { pressed = false; off.abort(); }, { signal: off.signal }); });
  win.el.addEventListener('keydown', (e) => {
    const step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0, order = [...list.querySelectorAll<HTMLElement>('.log__row')];
    if (step && order.length) { const i = order.findIndex((x) => x.classList.contains('is-followed')); order[Math.max(0, Math.min(order.length - 1, i + step))]!.click(); e.preventDefault(); }
  });
  for (const e of ['local:quests', 'local:tales', 'local:zone', 'level', 'local:inventory', 'local:seekers', 'local:party'] as const) ui.on(e, () => { stale = true; });

  return {
    update() {
      if (!win.open || pressed) return;
      if (tracking.pinned !== pins || tracking.followed !== followed) stale = true;
      if (!stale) return;
      stale = false;
      pins = tracking.pinned; followed = tracking.followed;
      const tasks = all();
      if (!tasks.some((t) => t.id === chosen)) chosen = (tasks.find((t) => t === tracking.followed) ?? tasks[0])?.id ?? null;
      const mine = tasks.flatMap((t) => (t.kind === 'tale' ? [t.d] : [])), n = roomTaken(mine, state.me?.level ?? 1), old = mine.length - n;
      count(`${n} of ${MAX_ACTIVE_TALES} quests${old > 0 ? `, and ${old} you have outgrown` : ''}`);
      foot.classList.toggle('is-full', n >= MAX_ACTIVE_TALES);
      drawCalls(); drawList(tasks);
      drawPage(tasks.find((t) => t.id === chosen));
    },
  };
}
