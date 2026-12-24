import { GOODS, MAX_ACTIVE_TALES, PEOPLE, TALES, endOf, taleGifts, worthOf, type ItemInstance, type PersonDef, type PersonId, type Service, type TaleAnswer, type TaleDef, type TaleOffer } from '@frontier/shared';
import { div, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { lessonRows } from '../logic/lessons.ts';
import { junkOf } from '../logic/money.ts';
import { countText, isErrand, openLine, taleStatus, type TaleStatus, TALE_PAGES } from '../logic/tales.ts';
import { waitText } from '../logic/quests.ts';
import { canAct, favourite, firstPage, goOn, hasHall, paragraphs, SERVICE_TEXT, talkRows, type TalkRow } from '../logic/talk.ts';
import { coinRow } from '../parts/coins.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { ANSWER_MS, dressRow, ECHO_MS, isOver, listRow, markIcon, pageFoot, STATUS_MARK, type Dialog, type ListRow } from './dialog.ts';
import { drawGoals } from './goals.ts';
import { createGoodCell } from './goods.ts';
import { createItemCell, drawDiff, verdictFor } from './items.ts';
import { comparison, roleOf } from '../logic/gear.ts';
import { createFigure } from './figure.ts';

interface Line { row: ListRow; sub: (t: string) => void }

/** Talking to somebody in Briarvale or on the continent, or reading what is nailed to a board: what they say, what they want done, and what they are there for. */
const PAGES = TALE_PAGES.length;
export function createTalkWindow(ui: Ui, tracking: Tracking): Part & Dialog {
  const { state, intents } = ui.g;
  const win = ui.windows.create({
    id: 'talk', title: 'Somebody', group: 'left',
    onClose: () => { figure.leave(); if (waiting?.id) quietUntil = performance.now() + ECHO_MS; npc = -1; waiting = null; },
  });
  const title = textOf(div('offers__place', win.body));
  const hall = div('talk__hall', win.body);
  const says = div('offers__story talk__says', hall), list = div('talk__list', hall);
  const page = div('offers__page talk__page', win.body);

  let npc = -1;
  let offers: readonly TaleOffer[] = [], services: readonly Service[] = [], answers: readonly TaleAnswer[] = [];
  /** The tale whose page is open; null in the hall. */
  let open: string | null = null;
  /** There is a hall to go back to. Where one tale is all there is, there is none. */
  let hallBehind = false;
  let chosen = 0;
  /** Sent, not answered yet. `heard`: at least the log has moved. */
  let waiting: { id: string | null; until: number; heard: boolean; goOn: boolean } | null = null;
  /** My log has moved on since they answered. */
  let logIsNewer = false;
  let lastNpc = -1, quietUntil = 0, shownPage = '';
  /** Which of the things offered I want, and for which tale. */
  let gift = 0, giftOf = '';
  /** Me, wearing what I am about to choose. */
  const figure = createFigure(ui);
  const lines: Line[] = [];

  const rows = (): TalkRow[] => talkRows(offers.map((offer) => ({ offer, status: taleStatus(offer, state.tales, logIsNewer) })), services, answers);
  const statusOf = (id: string): TaleStatus | null => { const r = rows().find((x) => x.t === 'tale' && x.id === id); return r?.t === 'tale' ? r.status : null; };

  const send = (action: 'accept' | 'turnin' | 'abandon', id: string) => {
    if (waiting) return;
    waiting = { id, until: performance.now() + ANSWER_MS, heard: false, goOn: action !== 'abandon' };
    if (action === 'abandon') tracking.giveUp(id); else intents.quest(action, id, action === 'turnin' && giftOf === id ? gift : undefined);
    draw();
  };
  const serve = (what: Service) => {
    if (waiting) return;
    waiting = { id: null, until: performance.now() + ANSWER_MS, heard: false, goOn: false };
    intents.service(npc, what);
    draw();
  };
  const choose = (i: number) => {
    const r = rows()[i];
    if (!r || waiting) return;
    chosen = i;
    if (r.t === 'service') { serve(r.what); return; }
    if (r.t === 'answer') { waiting = { id: null, until: performance.now() + ANSWER_MS, heard: false, goOn: false }; intents.answer(npc, r.tale, r.goal); draw(); return; }
    open = r.id;
    draw();
  };

  // ── The hall ──
  const who = (): PersonDef | undefined => PEOPLE[state.entities.get(npc)?.meta.who as PersonId];
  /** A coach of the vale goes to one place; one of the continent goes wherever I have been. */
  const serviceSay = (what: Service): string => (what === 'travel' && who()?.stable ? 'Where do your coaches go?' : SERVICE_TEXT[what].say);
  const restsFor = (id: string): number => { const at = state.tales.resting?.[id]; return at === undefined ? 0 : (at - performance.now()) / 1000; };
  const serviceNote = (what: Service): string => {
    if (what === 'travel' && who()?.stable) return 'To every stable and every waystone you have been to';
    const cls = state.classId, inv = state.inv;
    if (what === 'trade' && junkOf(inv?.goods ?? {}).n > 0) return 'Your odds and ends are worth coin here';
    if (what === 'train' && cls && state.self) {
      const { now, later } = lessonRows(cls, state.self.known, state.me?.level ?? 1, inv?.coins ?? 0), can = now.filter((r) => r.state === 'open').length;
      return can > 0 ? `${can === 1 ? 'One lesson is' : `${can} lessons are`} open to you` : now.length > 0 ? 'You are ready, but your purse is not' : later[0] ? `Something new at level ${later[0].lesson.level}` : 'You know all they can teach';
    }
    if (what === 'rest' && state.me?.auras.some((a) => a.id === 'rested')) return 'You are well rested. Sleep on, and it starts again';
    return SERVICE_TEXT[what].note;
  };
  const makeLine = (i: number): Line => { const row = listRow(list, i, choose); return { row, sub: textOf(div('offer__sub', row.el)) }; };
  const drawHall = () => {
    const all = rows();
    while (lines.length > all.length) lines.pop()!.row.el.remove();
    list.hidden = all.length === 0;
    all.forEach((r, i) => {
      const l = lines[i] ??= makeLine(i);
      if (r.t === 'answer') {
        dressRow(l.row, 'is-service is-answer', iconClass('mk', 'say'), i === chosen);
        l.row.name(r.say); l.row.note(''); l.sub('');
        return;
      }
      if (r.t === 'service') {
        dressRow(l.row, 'is-service', iconClass('sv', r.what === 'delve' ? 'travel' : r.what), i === chosen);
        l.row.name(serviceSay(r.what)); l.row.note(''); l.sub(serviceNote(r.what));
        return;
      }
      const d = TALES[r.id]!, mine = state.tales.log.find((t) => t.id === r.id), going = mine ? countText(openLine(mine, d)) : '';
      dressRow(l.row, `is-${r.status}`, markIcon(STATUS_MARK[r.status]!), i === chosen);
      l.row.name(d.name);
      l.row.note(r.status === 'level' ? `Level ${d.minLevel}` : r.status === 'active' ? going || 'Under way' : r.status === 'ready' && !isErrand(d) ? 'Done' : r.status === 'resting' ? waitText(restsFor(r.id)) : r.status === 'past' ? `Level ${d.level}` : '');
      l.sub('');
    });
  };

  // ── A page ──
  const drawPage = (d: TaleDef, s: TaleStatus) => {
    page.replaceChildren();
    const c = state.classId ?? 'warrior', mine = state.tales.log.find((t) => t.id === d.id), scroll = div('talk__scroll', page);
    if (d.page) div('offers__label', scroll, `The book of the bounds, page ${d.page} of ${PAGES}`);
    div('offers__name', scroll, d.name);
    const story = div('offers__story', scroll);
    for (const t of paragraphs(s === 'ready' ? endOf(d, mine?.parts ?? []).done : s === 'active' ? d.wait : d.text)) div('', story, t);

    if (s !== 'ready') {
      drawGoals(scroll, d, s === 'active' ? mine?.parts ?? [] : null, c, state.me?.level ?? 1);
    }

    const pay = div('offers__pay', scroll);
    div('offers__label', pay, 'Reward');
    div('offers__coin', pay, `+${d.rewards.xp} experience`);
    coinRow(pay, d.rewards.coins, 'offers__coin');
    const offered = taleGifts(d, c), goods = Object.entries(d.rewards.goods ?? {});
    if (giftOf !== d.id) { giftOf = d.id; gift = bestOf(offered); }
    if (offered.length || goods.length) {
      const pick = s === 'ready' && offered.length > 1;
      if (offered.length > 1) div('talk__choose', scroll, pick ? 'Choose one' : 'One of these, when it is done');
      const gifts = div('talk__gifts', scroll), boxes: HTMLElement[] = [];
      // The things side by side, and below them the one I am looking at: on me, and what it changes.
      const look = offered.length && (s === 'ready' || offered.length === 1) ? div('talk__look', scroll) : null, words = look ? div('talk__words', look) : null;
      const choose = (n: number): void => {
        const gear = offered[n]!;
        gift = n;
        boxes.forEach((b, i) => { b.classList.toggle('is-chosen', pick && i === n); if (pick) b.setAttribute('aria-checked', String(i === n)); });
        if (!words) return;
        words.replaceChildren();
        words.dataset.rarity = gear.rarity;
        div('loot__name', words, gear.name);
        drawDiff(div('', words), ui, gear);
        if (s === 'ready') figure.wear(gear);
      };
      offered.forEach((gear, n) => {
        const box = div(`talk__gear ${pick ? 'talk__gear--pick' : ''}`, gifts);
        createItemCell(ui, box, null, 'right', () => '').set(gear);
        boxes.push(box);
        if (!pick) return;
        box.setAttribute('role', 'radio');
        box.setAttribute('aria-label', gear.name);
        div('keycap', box, String(n + 1));
        box.addEventListener('click', () => choose(n));
      });
      for (const [id, n] of goods) if (GOODS[id]) createGoodCell(ui, gifts, 'right', () => '').set(GOODS[id], n);
      if (pick) gifts.setAttribute('role', 'radiogroup');
      if (look) { if (s === 'ready') look.prepend(figure.el); else look.prepend(boxes[0]!); }
      if (offered.length) choose(gift < offered.length ? gift : 0);
    }

    const { button, say } = pageFoot(page, waiting !== null), count = mine ? countText(openLine(mine, d)) : '';
    if (s === 'available' || s === 'past') button('Accept', 'btn--big', 'Enter', () => send('accept', d.id));
    else if (s === 'ready') button(isErrand(d) ? 'I came as asked' : 'Hand it in', 'btn--big', 'Enter', () => send('turnin', d.id));
    else if (s === 'resting') say(`Posted again ${waitText(restsFor(d.id))}.`);
    else if (s === 'active') { say(count ? `Under way: ${count}.` : 'Under way.'); button('Give up', 'btn--plain', '', () => send('abandon', d.id)); } else if (s === 'level') say(`Come back at level ${d.minLevel}.`);
    else say(`You already carry ${MAX_ACTIVE_TALES} quests. Finish or give up one first.`);
    if (hallBehind) button('Back', 'btn--plain', 'Esc', () => { back(); });
  };

  /** What helps me most is chosen already: whoever just presses Enter gets something sensible. */
  const bestOf = (offered: readonly ItemInstance[]): number => {
    let best = 0, most = -Infinity;
    offered.forEach((g, i) => { const v = verdictFor(ui, g) === 'no' ? -1e9 : worthOf(comparison(g, state.inv, state.classId).change, roleOf(state.classId), state.classId); if (v > most) { most = v; best = i; } });
    return best;
  };

  const draw = () => {
    const s = open === null ? null : statusOf(open), d = open === null ? undefined : TALES[open];
    if (!d || !s) open = null;
    hall.hidden = open !== null;
    page.hidden = open === null;
    win.el.classList.toggle('is-waiting', waiting !== null);
    if (open === null || !d || !s) { shownPage = ''; drawHall(); return; }
    // What the page depends on. Anything else must not swap a button under the mouse.
    const mine = state.tales.log.find((t) => t.id === d.id), key = [d.id, s, waiting !== null, hallBehind, mine?.parts.join() ?? '', d.rewards.gear || d.rewards.named ? Object.values(state.inv?.gear ?? {}).map((i) => i?.uid ?? '').join() : ''].join('|');
    if (key !== shownPage) { shownPage = key; drawPage(d, s); }
  };
  const back = (): boolean => {
    if (open === null || !hallBehind) return false;
    open = null;
    chosen = favourite(rows());
    draw();
    return true;
  };

  /** The conversation has moved on: to the next thing to say yes to, to the hall, or to an end. */
  const answered = () => {
    const w = waiting, all = rows();
    waiting = null;
    if (!win.open) return;
    if (w?.goOn) {
      const next = goOn(all);
      if (next === 'bye') { ui.windows.toggle('talk', false); return; }
      open = next.page;
    }
    hallBehind = hasHall(all);
    chosen = favourite(all);
    draw();
  };

  ui.on('local:talk', (ev) => {
    const again = win.open && npc === ev.npc;
    // An answer to something I said before I closed the window: do not open it again.
    if (!again && performance.now() < quietUntil && ev.npc === lastNpc) return;
    npc = lastNpc = ev.npc; offers = ev.tales; services = ev.services; answers = ev.answers ?? []; logIsNewer = false;
    const p = PEOPLE[ev.who];
    win.setTitle(p.name);
    title(p.title);
    says.replaceChildren(...paragraphs(ev.text).map((t) => div('', null, t)));
    if (again && waiting) { answered(); return; }
    const all = rows();
    hallBehind = hasHall(all);
    if (!again) { waiting = null; open = ev.said ? null : firstPage(all); shownPage = ''; chosen = favourite(all); ui.windows.toggle('talk', true); }
    draw();
  });
  ui.on('local:tales', () => { if (state.tales.log.some((t) => t.status === 'ready' && Object.hasOwn(TALES, t.id) && taleGifts(TALES[t.id]!, state.classId ?? 'warrior').length > 0)) figure.soon(); logIsNewer = true; if (waiting?.id) waiting.heard = true; else if (win.open) draw(); });
  ui.on('local:inventory', () => { if (win.open && !waiting) draw(); });
  ui.on('aura', (ev) => { if (win.open && ev.on && ev.dst === state.me?.id && ev.aura === 'rested') answered(); });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error' && waiting) { waiting = null; draw(); } });

  return {
    get open() { return win.open; },
    pick(n) {
      if (open !== null) {
        const boxes = page.querySelectorAll<HTMLElement>('.talk__gear--pick');
        boxes[n - 1]?.click();
        return boxes[n - 1] !== undefined;
      }
      if (n < 1 || n > rows().length) return false;
      choose(n - 1);
      return true;
    },
    act() {
      if (open === null) { if (chosen >= 0) choose(chosen); return; }
      const s = statusOf(open);
      if (s && canAct(s)) send(s === 'ready' ? 'turnin' : 'accept', open);
    },
    back,
    update(_dt, now) {
      if (!win.open) return;
      if (isOver(ui, npc)) { ui.windows.toggle('talk', false); return; }
      if (waiting && now > waiting.until) { if (waiting.heard) answered(); else { waiting = null; draw(); } }
    },
  };
}
