import { repairCost } from '@frontier/shared/frontline';
import { AT_HOME, BUYBACK_SIZE, emptyGear, itemWorth, PEOPLE, VENDORS, type ClassId, type ItemInstance, type PersonId, type VendorId } from '@frontier/shared';
import type { ShopView } from '../../contracts.ts';
import { animate, div, h, keepFocusOut, textOf } from '../dom.ts';
import { goodLine } from '../logic/goods.ts';
import { buyRefusal, junkOf, pagesOf, takes, waresOf, type Ware, type WarePage } from '../logic/money.ts';
import { coinRow } from '../parts/coins.ts';
import type { Part, Ui } from '../ui.ts';
import type { Drag } from './drag.ts';
import { ECHO_MS, type Dialog } from './dialog.ts';
import { createGoodCell } from './goods.ts';
import { createItemCell, drawDiff, type ItemCell } from './items.ts';

/** Shift buys this many at once. */
const HANDFUL = 5;

export interface Shop extends Part, Dialog { /** While a merchant serves me, a click in the bag sells. */ readonly open: boolean }

interface Row { el: HTMLElement; ware: Ware; refresh(): void }

/** A merchant's counter beside my bag: what they have, what it would change, and what I sold by mistake. */
export function createShopWindow(ui: Ui, drag: Drag): Shop {
  const { state, intents } = ui.g;
  let seen: ShopView | null = null, mine = false, quiet = 0, asked = 0, stockOf = '', chosen = -1, dirty = false;
  const win = ui.windows.create({
    id: 'shop', title: 'Wares', group: 'left',
    // The bag came with it and goes with it, unless it was open before.
    onClose: () => { if (performance.now() - asked < ECHO_MS) quiet = performance.now() + ECHO_MS; if (mine) ui.windows.toggle('bag', false); mine = false; },
  });
  const by = textOf(div('offers__place', win.body));
  const tabs = div('shelves', win.body), list = div('wares', win.body);
  const again = div('regret', win.body);
  div('regret__h', again, 'Sold a moment ago');
  const shelf = div('regret__shelf', again);
  const foot = div('wares__foot', win.body);
  const junk = h('button', 'btn btn--plain wares__junk', foot, { type: 'button', tabindex: '-1' });
  keepFocusOut(junk);
  const junkText = textOf(h('span', '', junk)), junkCoins = coinRow(junk);
  junk.addEventListener('click', () => { asked = performance.now(); intents.sellJunk(); });
  // A smith mends what I wear. There when something is worn, so that nobody asks himself what it is for.
  const mend = h('button', 'btn btn--plain wares__junk', foot, { type: 'button', tabindex: '-1' });
  keepFocusOut(mend);
  const mendText = textOf(h('span', '', mend)), mendCoins = coinRow(mend);
  mend.addEventListener('click', () => { asked = performance.now(); intents.repair(); });
  div('wares__hint', foot, 'Click something in your bag to sell it.');

  // Dropped on the counter: the same question as a click in the bag.
  drag.target({ el: win.el, takes: (_item, from) => win.open && from === 'bag', drop: (_item, _from, cell) => cell.el.click() });

  const refuse = (text: string) => ui.g.bus.emit({ e: 'local:notice', text, kind: 'error' });
  const say = () => { asked = performance.now(); ui.tips.hide(); };

  const buy = (r: Row, many: boolean) => {
    const inv = state.inv;
    if (!inv) return;
    const why = buyRefusal(r.ware, inv);
    if (why) { refuse(why); return; }
    say();
    // The answer is a moment away; that the hand has gone out shows at once.
    animate(r.el, [{ filter: 'brightness(1.25)' }, { filter: 'none' }], 260);
    const n = takes(r.ware, many && r.ware.t === 'good' ? HANDFUL : 1, inv);
    intents.buy(r.ware.id, n > 1 ? n : undefined);
  };

  const rows: Row[] = [];
  const mark = () => rows.forEach((r, i) => r.el.classList.toggle('is-chosen', i === chosen));
  const row = (ware: Ware, i: number): Row => {
    const el = div('ware', list);
    el.dataset.ware = ware.id;
    div('keycap', el, String(i + 1));
    if (ware.t === 'good') createGoodCell(ui, el, 'right', () => { const have = state.inv?.goods[ware.id] ?? 0; return ware.def.kind === 'horse' ? (have ? 'Yours already' : '') : `${have ? `You carry ${have}. ` : ''}Shift+click buys ${HANDFUL}`; }, () => ware.price).set(ware.def, 1);
    else createItemCell(ui, el, null, 'right', () => '', () => ware.price).set(ware.item);
    const t = div('ware__text', el);
    if (ware.t === 'gear') el.dataset.rarity = ware.item.rarity;
    div('loot__name', t, ware.t === 'good' ? ware.def.name : ware.item.name);
    const sub = div('loot__diff', t);
    const b = h('button', 'btn ware__buy', el, { type: 'button', tabindex: '-1', 'aria-label': `Buy ${ware.t === 'good' ? ware.def.name : ware.item.name}` });
    keepFocusOut(b);
    coinRow(b, ware.price);
    const r: Row = {
      el, ware,
      refresh() {
        const inv = state.inv, level = state.me?.level ?? 1;
        el.classList.toggle('is-dear', !!inv && inv.coins < ware.price);
        if (ware.t === 'gear') { drawDiff(sub, ui, ware.item); return; }
        sub.className = `loot__diff ${level < ware.def.minLevel ? 'is-worse' : ''}`;
        sub.textContent = level < ware.def.minLevel ? `From level ${ware.def.minLevel}` : goodLine(ware.def);
      },
    };
    b.addEventListener('click', (e) => { chosen = i; mark(); buy(r, e.shiftKey); });
    el.addEventListener('click', (e) => { if (!b.contains(e.target as Node)) { chosen = i; mark(); } });
    r.refresh();
    return r;
  };
  let pages: WarePage[] = [], page = 0;
  const show = (n: number) => {
    page = n;
    list.replaceChildren();
    rows.length = 0;
    pages[n]?.wares.forEach((w, i) => rows.push(row(w, i)));
    list.scrollTop = 0;
    chosen = -1;
    [...tabs.children].forEach((b, i) => { b.classList.toggle('is-on', i === n); b.setAttribute('aria-pressed', String(i === n)); });
  };
  /** Opens on the best I can wear already: that is what one goes to a smith for. */
  const stock = (v: VendorId, c: ClassId, rate: number) => {
    pages = pagesOf(waresOf(v, c, rate));
    tabs.replaceChildren();
    tabs.hidden = pages.length < 2;
    if (pages.length > 1) pages.forEach((p, i) => { const b = h('button', 'pick', tabs, { type: 'button', tabindex: '-1', text: p.name }); keepFocusOut(b); b.addEventListener('click', () => { ui.tips.hide(); show(i); }); });
    const level = state.me?.level ?? 1, wearable = pages.map((p) => p.wares.some((w) => w.t === 'gear' && w.item.req <= level && w.item.rarity === 'common'));
    show(AT_HOME ? Math.max(0, wearable.lastIndexOf(true)) : 0);
  };

  const cells: ItemCell[] = Array.from({ length: BUYBACK_SIZE }, () => {
    const c = createItemCell(ui, shelf, null, 'right', () => 'Click to take it back', (i) => itemWorth(i));
    c.el.addEventListener('click', () => { if (c.item) regret(c.item); });
    return c;
  });
  const regret = (item: ItemInstance) => {
    const inv = state.inv;
    if (!inv) return;
    const why = buyRefusal({ t: 'gear', id: item.uid, item, price: itemWorth(item) }, inv);
    if (why) { refuse(why); return; }
    say();
    intents.buyBack(item.uid);
  };

  const draw = () => {
    if (!seen) return;
    for (const r of rows) r.refresh();
    again.hidden = seen.buyback.length === 0;
    cells.forEach((c, i) => { const it = seen!.buyback[i] ?? null; c.set(it); c.el.hidden = !it; });
    const j = junkOf(state.inv?.goods ?? {});
    junk.hidden = j.n === 0;
    junkText(AT_HOME ? `Sell ${j.n} odds and ends for ` : `Sell all junk (${j.n}) for `);
    junkCoins.set(j.coins);
    const cost = VENDORS[seen.vendor].repairs ? repairCost(state.inv?.gear ?? emptyGear()) : 0;
    mend.hidden = cost === 0;
    mendText('Repair all your gear for ');
    mendCoins.set(cost);
  };
  ui.on('local:inventory', () => { dirty = true; });

  return {
    get open() { return win.open; },
    pick(n) { if (n < 1 || n > rows.length) return false; chosen = n - 1; mark(); return true; },
    act(more = false) { const r = rows[chosen]; if (r) buy(r, more); },
    update(_dt, now) {
      // Compared by reference: opened, changed, and closed are all a new value.
      const s = state.shop;
      if (s !== seen) {
        const was = seen;
        seen = s;
        dirty = true;
        if (!s) ui.windows.toggle('shop', false);
        else {
          const cls = state.classId ?? 'warrior', key = `${s.vendor}:${cls}:${s.rate}`;
          if (key !== stockOf) { stockOf = key; stock(s.vendor, cls, s.rate); }
          if (!win.open && (now > quiet || !was || was.npc !== s.npc)) {
            const e = state.entities.get(s.npc), who = e?.meta.town || e?.meta.war ? { name: e.name, title: String(e.meta.title ?? '') } : PEOPLE[state.entities.get(s.npc)?.meta.who as PersonId] ?? Object.values(PEOPLE).find((p) => p.vendor === s.vendor);
            win.setTitle(VENDORS[s.vendor].title);
            by(who ? `${who.name}${AT_HOME ? `, ${who.title}` : ''}${s.rate < 1 ? `. ${Math.round((1 - s.rate) * 100)} in a hundred off, now that the wagons come through` : ''}${VENDORS[s.vendor].note ? `. ${VENDORS[s.vendor].note}` : ''}` : '');
            chosen = -1; mark();
            mine = !ui.windows.isOpen('bag');
            // The counter last, so that Esc closes it first and takes the bag along.
            ui.windows.toggle('bag', true);
            ui.windows.toggle('shop', true);
          }
        }
      }
      if (dirty && win.open) { dirty = false; draw(); }
    },
  };
}
