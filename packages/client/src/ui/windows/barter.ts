import { powerOf } from '@frontier/shared/frontline';
import { AT_HOME, BARTER_ASK_MS, BARTER_PLACES, CLASSES, GOODS, NOTHING, freeOf, keptWords, purse, shown, type GoodDef, type ItemInstance, type Offer, type WireBarter, type WireHalf, type WireThing } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { changeOf, countOf, noRoom, present, putGood, putItem, stateOf, stepOf, takeOut } from '../logic/barter.ts';
import { whatOf } from '../logic/friends.ts';
import { goodLine, KIND_NAMES } from '../logic/goods.ts';
import { coinRow } from '../parts/coins.ts';
import { tipText } from '../parts/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import type { Drag } from './drag.ts';
import { createGoodCell } from './goods.ts';
import { createItemCell, diffLine } from './items.ts';

export const BARTER_KEY = 'G';
/** What has changed stays marked for so long. */
const MARK_MS = 6000;
/** The button that has just said "Lock" does not mean "Accept" with the second half of the same double click. */
const CALM_MS = 700;
/** Numbers are sent when the fingers rest. */
const TYPED_MS = 350;

export interface BarterWindow extends Part {
  /** While it is, a click in the bag offers. */
  readonly open: boolean;
  /** Goes up with every change of what I offer. */
  readonly version: number;
  offers(uid: string): boolean;
  countOf(id: string): number;
  put(item: ItemInstance): void;
  putGood(def: GoodDef, all: boolean): void;
  /** The key: locks, and then accepts. */
  press(): void;
}

interface Row { set(t: WireThing | null, changed: boolean): void }
interface Half { el: HTMLElement; rows: Row[]; name: (v: string) => void; what: (v: string) => void; art: HTMLElement; state: (v: string) => void; is: (v: string) => void; coins: HTMLElement; coinsChanged: (v: boolean) => void; odd: (v: boolean) => void }

/** Two halves, mine and theirs, beside my bag. What I put in shows at once; what counts is what the server says lies there. */
export function createBarterWindow(ui: Ui, drag: Drag): BarterWindow {
  const { state, intents } = ui.g;
  let seen: WireBarter | null = null, draft: Offer = NOTHING, sent = 0, version = 0, mineBag = false, stale = false, markedUntil = 0, bothAt = 0, typedAt = 0, said: { text: string; bad: boolean } | null = null;
  /** Their half as it was before the change that is being shown. One thing out and another one in is one change, however quickly it goes. */
  let base: WireHalf | null = null;
  let marks: { things: ReadonlySet<number>; coins: boolean } = { things: new Set(), coins: false };
  const win = ui.windows.create({
    id: 'barter', title: 'Trade', group: 'left', modal: true,
    // The bag came with it and goes with it, unless it was open before. Closing it is a way of saying no.
    onClose: () => { if (state.barter) intents.barter({ k: 'end' }); drag.cancel(); if (mineBag) ui.windows.toggle('bag', false); mineBag = false; },
  });
  const table = div('deal', win.body);

  // ── The two halves ──
  const half = (cls: string, own: boolean): Half => {
    const el = div(`deal__half ${cls}`, table), head = div('deal__head', el), art = div('deal__art', head), who = div('deal__who', head);
    const name = textOf(div('deal__name', who)), what = textOf(div('deal__what', who)), badge = div('deal__state', head), odd = h('div', 'deal__odd', head, { role: 'img', 'aria-label': 'A lot for nothing', text: '!' });
    ui.tips.attach(odd, (into) => { delete into.dataset.rarity; tipText(into, own ? 'You give a lot, and get next to nothing for it.' : 'They give a lot, and get next to nothing for it.'); return true; }, 'right');
    const list = div('deal__list', el), rows = Array.from({ length: BARTER_PLACES }, (_, i) => row(list, i, own));
    return { el, rows, name, what, art, state: textOf(badge), is: oneOf(el, 'is-'), coins: div('deal__coins', el), coinsChanged: () => {}, odd: shownOf(odd) };
  };
  const row = (into: HTMLElement, i: number, own: boolean): Row => {
    const el = div('deal__row', into), side = own ? 'left' : 'right', back = own ? 'Click to take it back' : '';
    const gear = createItemCell(ui, el, null, side, () => back), pile = createGoodCell(ui, el, side, () => back);
    const text = div('deal__text', el), name = textOf(div('deal__thing', text)), sub = textOf(div('deal__sub', text)), marked = flagOf(el, 'is-changed'), foreign = flagOf(el, 'is-foreign');
    let now: WireThing | null = null;
    if (own) for (const c of [gear.el, pile.el]) c.addEventListener('click', () => { if (now) { ui.tips.hide(); change(takeOut(draft, i)); } });
    const many = own ? h('input', 'deal__n', el, { type: 'text', inputmode: 'numeric', maxlength: 3, 'aria-label': 'How many' }) : div('deal__n', el);
    if (many instanceof HTMLInputElement) {
      ownKeys(many);
      many.addEventListener('focus', () => many.select());
      many.addEventListener('change', () => { if (now && 'good' in now) use(putGood(draft, now.good, Number(many.value), state.inv ? freeOf(state.inv, now.good) : 0)); draw(); });
    }
    return {
      set(t, changed) {
        now = t;
        el.classList.toggle('has-thing', !!t);
        gear.el.hidden = !!t && 'good' in t; pile.el.hidden = !gear.el.hidden;
        gear.set(t && 'item' in t ? t.item : null);
        const def = t && 'good' in t ? GOODS[t.good] ?? null : null, n = t && 'good' in t ? t.n : 0;
        pile.set(def, 1);
        if (t && 'item' in t) el.dataset.rarity = t.item.rarity; else delete el.dataset.rarity;
        name(t ? 'item' in t ? t.item.name : def?.name ?? '' : '');
        const why = t && 'item' in t ? diffLine(ui, t.item) : '';
        sub(!t ? '' : 'item' in t ? (!own && (!AT_HOME || why.startsWith('Not for')) ? why : AT_HOME ? `Item level ${t.item.ilvl}, needs ${t.item.req}` : `Power ${powerOf(t.item.ilvl)}`) : !def ? '' : def.effect ? goodLine(def) : KIND_NAMES[def.kind]);
        foreign(!own && !!t && ('item' in t ? why.startsWith('Not for') || why.startsWith('From level') : (def?.minLevel ?? 1) > (state.me?.level ?? 1)));
        many.hidden = n === 0;
        if (many instanceof HTMLInputElement) { if (document.activeElement !== many) many.value = String(n); } else many.textContent = n > 1 ? `× ${n}` : '';
        marked(changed);
      },
    };
  };
  /** Typing belongs to the field: nobody walks off while writing a number. */
  function ownKeys(field: HTMLInputElement): void {
    field.addEventListener('keydown', (e) => { if (e.code === 'Tab') return; e.stopPropagation(); if (e.code === 'Escape' || e.code.endsWith('Enter')) { e.preventDefault(); field.blur(); } });
    field.addEventListener('input', () => { const clean = field.value.replace(/\D/g, ''); if (clean !== field.value) field.value = clean; });
  }
  const mine = half('deal__half--mine', true), theirs = half('deal__half--theirs', false);
  const fields = (['gold', 'silver', 'copper'] as const).map((k) => {
    const label = h('label', 'deal__coin', mine.coins, { title: k[0]!.toUpperCase() + k.slice(1) });
    const f = h('input', 'deal__money', label, { type: 'text', inputmode: 'numeric', maxlength: k === 'gold' ? 5 : 2, placeholder: '0', 'aria-label': `${k} to give` });
    div(`coins__c ${iconClass('cn', k)}`, label);
    ownKeys(f);
    f.addEventListener('focus', () => f.select());
    f.addEventListener('input', () => { typedAt = performance.now(); });
    f.addEventListener('change', () => { money(); });
    return f;
  });
  const theirCoins = coinRow(theirs.coins), noCoins = div('deal__none', theirs.coins, 'No money');
  const coinsMarked = flagOf(theirs.coins, 'is-changed');

  const word = div('deal__word', win.body), wordText = textOf(word), wordBad = flagOf(word, 'is-bad');
  word.setAttribute('role', 'status');
  const foot = div('deal__foot', win.body), main = h('button', 'btn btn--go deal__go', foot, { type: 'button' }), mainText = textOf(h('span', '', main)), mainKey = div('keycap', main), printKey = textOf(mainKey);
  ui.onKeys(() => printKey(ui.key('barter')));
  const again = h('button', 'btn btn--plain', foot, { type: 'button', text: 'Change' }), stop = h('button', 'btn btn--plain', foot, { type: 'button', text: 'End' });
  for (const b of [main, again, stop]) keepFocusOut(b);
  main.addEventListener('click', () => press());
  again.addEventListener('click', () => intents.barter({ k: 'lock', on: false }));
  stop.addEventListener('click', () => ui.windows.toggle('barter', false));

  // ── What I do ──
  const refuse = (text: string): void => ui.g.bus.emit({ e: 'local:notice', text, kind: 'error' });
  function change(next: Offer): void {
    if (!seen || next === draft) return;
    draft = next;
    version++;
    stale = true;
    intents.barter({ k: 'offer', n: ++sent, things: [...next.things], coins: next.coins });
  }
  const use = (r: ReturnType<typeof putItem>): void => { if ('why' in r) refuse(r.why); else change(r.offer); };
  /** More than I have becomes all I have. */
  const money = (): void => {
    typedAt = 0;
    const [g, s, c] = fields.map((f) => Number(f.value) || 0) as [number, number, number], coins = Math.min(state.inv?.coins ?? 0, g * 10_000 + s * 100 + c);
    if (coins !== draft.coins) change({ ...draft, coins });
    stale = true;
  };
  const pause = (): number => (seen ? Math.max(seen.openAt - state.serverNow() + 60, bothAt + CALM_MS - performance.now()) : 0);
  const press = (): void => {
    if (!seen) return;
    if (typedAt > 0) money();
    const step = stepOf(seen, pause());
    if (step.does === 'lock') intents.barter({ k: 'lock', on: true }); else if (step.does === 'accept') intents.barter({ k: 'accept', rev: seen.rev });
    if (step.does) animate(main, [{ filter: 'brightness(1.3)' }, { filter: 'none' }], 220);
  };
  drag.target({ el: win.el, takes: (_item, from) => win.open && from === 'bag', drop: (item) => use(putItem(draft, item)) });

  // ── Drawing ──
  const drawHalf = (x: Half, wire: WireHalf, things: readonly WireThing[], changed: ReadonlySet<number>): void => {
    x.rows.forEach((r, i) => r.set(things[i] ?? null, changed.has(i)));
    const is = stateOf(wire);
    x.is(is);
    x.state(is === 'open' ? 'Choosing' : is === 'locked' ? 'Locked' : 'Accepted');
  };
  const draw = (): void => {
    const b = seen, { inv } = state;
    if (!b || !inv) return;
    stale = false;
    const things = shown(inv, draft), my: WireHalf = { ...b.mine, things, coins: draft.coins }, odd = present(my, b.theirs);
    drawHalf(mine, b.mine, things, new Set());
    drawHalf(theirs, b.theirs, b.theirs.things, marks.things);
    mine.odd(odd === 'mine'); theirs.odd(odd === 'theirs');
    coinsMarked(marks.coins);
    const p = purse(draft.coins), parts = [p.gold, p.silver, p.copper];
    if (typedAt === 0) fields.forEach((f, i) => { if (document.activeElement !== f) f.value = parts[i] ? String(parts[i]) : ''; });
    theirCoins.set(b.theirs.coins);
    theirCoins.el.hidden = b.theirs.coins === 0; noCoins.hidden = b.theirs.coins > 0;
    const room = noRoom(inv, draft, b.theirs), words = room ? { text: room, bad: true } : said ?? (odd === 'mine' ? { text: 'You give a lot, and get next to nothing for it.', bad: true } : { text: b.mine.locked ? '' : 'Click something in your bag to offer it. Nothing changes hands before both have accepted.', bad: false });
    wordText(words.text); wordBad(words.bad);
    again.hidden = !b.mine.locked;
  };
  const face = (x: Half, name: string, classId: keyof typeof CLASSES, level: number, what: string): void => { x.name(name); x.what(what); x.art.className = `deal__art ${iconClass('cl', classId)}`; x.art.title = whatOf({ classId, level }); };

  // ── The question whether one wants to ──
  const ask = div('wants', ui.layers.windows), askText = textOf(div('asked__text', ask)), askShown = shownOf(ask);
  askShown(false);
  for (const [text, k, cls] of [['Trade', 'yes', 'btn--go'], ['Not now', 'no', '']] as const) {
    const b = h('button', `btn ${cls}`, ask, { type: 'button', text });
    keepFocusOut(b);
    b.addEventListener('click', () => { askShown(false); intents.barter({ k }); });
  }
  const left = div('', div('asked__left', ask));
  ui.on('local:barterAsk', () => { const a = state.barterAsk; askShown(a !== null); if (a) askText(`${a.from} would like to trade with you.`); });
  ui.on('local:inventory', () => { stale = true; });
  ui.on('level', () => { stale = true; });

  return {
    get open() { return win.open; },
    get version() { return version; },
    offers: (uid) => seen !== null && draft.things.some((t) => 'uid' in t && t.uid === uid),
    countOf: (id) => (seen ? countOf(draft, id) : 0),
    put(item) { use(putItem(draft, item)); },
    putGood(def, all) { const inv = state.inv, have = inv ? freeOf(inv, def.id) : 0; if (inv && have < 1 && inv.goods[def.id]) { ui.g.bus.emit({ e: 'local:notice', text: keptWords(inv, def.id), kind: 'error' }); return; } use(putGood(draft, def.id, all ? have : countOf(draft, def.id) + 1, have)); },
    press,
    update(_dt, now, srv) {
      const a = state.barterAsk;
      if (a && !ask.hidden) { const f = Math.max(0, (a.until - srv) / BARTER_ASK_MS); left.style.transform = `scaleX(${Math.round(f * 200) / 200})`; if (f <= 0) askShown(false); }
      const b = state.barter;
      if (b !== seen) {
        const was = seen;
        seen = b;
        stale = true;
        if (!b) { version++; ui.windows.toggle('barter', false); return; }
        if (!was) {
          draft = NOTHING; sent = b.n; said = null; base = null; marks = { things: new Set(), coins: false }; bothAt = 0; typedAt = 0; version++;
          win.setTitle(`Trade with ${b.name}`);
          face(mine, 'You give', state.classId ?? 'warrior', state.me?.level ?? 1, state.me?.name ?? '');
          face(theirs, b.name, b.classId, b.level, whatOf(b));
          for (const f of fields) f.value = '';
          mineBag = !ui.windows.isOpen('bag');
          ui.windows.toggle('friends', false);
          // This one last, so that Esc closes it first and takes the bag along.
          ui.windows.toggle('bag', true);
          ui.windows.toggle('barter', true);
        } else {
          if (changeOf(was.theirs, b.theirs, b.name).text) {
            const c = changeOf(base ??= was.theirs, b.theirs, b.name);
            marks = c; said = c.text ? { text: c.text, bad: c.less } : null; markedUntil = now + MARK_MS;
          }
          if (b.mine.locked && b.theirs.locked && !(was.mine.locked && was.theirs.locked)) bothAt = now;
        }
        // Nothing of mine is on its way: what the server has is what I have, also where it has said no.
        if (b.n >= sent) {
          const has: Offer = { coins: b.mine.coins, things: b.mine.things.map((t) => ('item' in t ? { uid: t.item.uid } : { good: t.good, n: t.n })) };
          if (JSON.stringify(has) !== JSON.stringify(draft)) { draft = has; version++; }
        }
      }
      if (!seen || !win.open) return;
      if (typedAt > 0 && now - typedAt > TYPED_MS) money();
      if (markedUntil > 0 && now > markedUntil) { markedUntil = 0; said = null; base = null; marks = { things: new Set(), coins: false }; stale = true; }
      if (stale) draw();
      const step = stepOf(seen, pause());
      mainText(step.text);
      main.disabled = step.does === null;
      mainKey.hidden = step.does === null;
    },
  };
}
