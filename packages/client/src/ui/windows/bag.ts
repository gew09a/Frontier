import { AT_HOME, coinText, goodEntry, GOODS, INVENTORY_SIZE, itemWorth, wearProblem, type GoodDef, type ItemInstance } from '@frontier/shared';
import { animate, div, h, keepFocusOut, textOf } from '../dom.ts';
import { goodIcon } from '../icons/index.ts';
import { storesOf } from '../logic/crafts.ts';
import { carried, sellGoodQuestion, sellQuestion } from '../logic/money.ts';
import { coinRow } from '../parts/coins.ts';
import type { Drag as BarDrag } from '../parts/drag.ts';
import type { Eating } from '../parts/eating.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import type { Bank } from './bank.ts';
import type { BarterWindow } from './barter.ts';
import type { Drag } from './drag.ts';
import { createGoodCell, type GoodCell } from './goods.ts';
import { createItemCell, verdictFor } from './items.ts';

interface Question { text: string; yes: string; no: string; bad: boolean; /** The piece it is about. */ uid?: string; act(): void }

/**
 * B or I: the bag. Double click or right click wears a piece of gear, dragging puts it anywhere else; a click eats or drinks a
 * good. While a storehouse is open a click stores, and at a merchant's counter it sells. What I might regret is asked first.
 */
export function createBagWindow(ui: Ui, bank: Bank, shop: { readonly open: boolean }, barter: BarterWindow, eating: Eating, drag: Drag, toBar: BarDrag, toStores: () => void = () => {}): Part {
  const { state, intents } = ui.g;
  let dirty = true;
  let asked: Question | null = null;
  const win = ui.windows.create({ id: 'bag', title: 'Bag', onOpen: () => { dirty = true; }, onClose: () => ask(null) });
  const grid = div('bag', win.body);
  const cells = Array.from({ length: INVENTORY_SIZE }, (_, at) => {
    const c = createItemCell(ui, grid, null, 'left', () => (barter.open ? 'Click to offer it. Right-click to wear' : shop.open ? 'Click to sell. Right-click to wear' : bank.open ? 'Click to store it. Right-click to wear' : 'Right-click to wear. Shift+click to destroy'));
    c.el.addEventListener('click', (e) => {
      const { item } = c;
      if (!item) return;
      if (barter.open) barter.put(item); else if (shop.open) sell(item); else if (bank.open) bank.store(item); else if (e.shiftKey) destroy(item);
    });
    c.el.addEventListener('dblclick', () => { if (c.item && !shop.open && !bank.open && !barter.open) wear(c.item); });
    c.el.addEventListener('contextmenu', () => { if (c.item) wear(c.item); });
    drag.source(c, 'bag');
    drag.target({
      el: c.el, takes: (_item, _from, cell) => cell !== c,
      drop(item, from) { if (from === 'bag') intents.moveItem(item.uid, at); else if (from === 'worn') takeOff(item, at); else bank.fetch(item); },
    }, true);
    return c;
  });
  // Between the squares, or on the coins: still the bag.
  drag.target({ el: win.el, takes: (_item, from) => from !== 'bag', drop(item, from) { if (from === 'worn') takeOff(item); else bank.fetch(item); } });
  function takeOff(item: ItemInstance, at?: number): void {
    const place = Object.entries(state.inv?.gear ?? {}).find(([, i]) => i?.uid === item.uid)?.[0];
    if (place) intents.unequip(place as Parameters<typeof intents.unequip>[0], at);
  }

  // ── Goods: as many squares as there are kinds ──
  const goods = div('bag bag--goods', win.body);
  const piles: GoodCell[] = [];
  const pile = (): GoodCell => {
    const c = createGoodCell(ui, goods, 'left', (d, n) => (d.kind === 'recipe' ? 'Known by heart. It is among the patterns of its trade' : d.kind === 'camp' ? 'Click to set up your camp where you stand' : barter.open && d.kind !== 'horse' ? `Click to offer one${n > 1 ? '. Shift+click to offer all' : ''}` : d.kind === 'horse' ? `Click to get on, or press ${ui.key('ride')}` : shop.open ? `Click to sell one${n > 1 ? '. Shift+click to sell all' : ''}` : d.kind === 'junk' ? 'Any merchant takes it' : `Click to ${d.kind === 'food' ? 'eat' : 'drink'}. Drag it onto the bar`));
    c.el.addEventListener('click', (e) => { if (!c.def) return; if (barter.open) barter.putGood(c.def, e.shiftKey); else if (shop.open && c.def.kind !== 'horse' && c.def.kind !== 'camp' && c.def.kind !== 'recipe') sellGood(c.def, e.shiftKey ? c.n : 1); else eating.use(c.def); });
    // Onto the action bar, by hand.
    toBar.source(c.el, () => (c.def?.effect ? { entry: goodEntry(c.def.id), from: null } : null));
    return c;
  };

  // Materials do not lie about in here: one line says that there are some, and leads to them.
  const stores = h('button', 'bag__stores', win.body, { type: 'button', tabindex: '-1' });
  keepFocusOut(stores);
  const storesPic = div('craft__pic', stores), storesText = textOf(h('span', '', stores)), storesN = textOf(h('b', '', stores));
  stores.addEventListener('click', () => { ui.tips.hide(); toStores(); });
  const foot = div('bag__foot', win.body);
  const countText = textOf(div('bag__count', foot));
  const sort = h('button', 'btn btn--plain bag__sort', foot, { type: 'button', tabindex: '-1', text: 'Sort' });
  keepFocusOut(sort);
  sort.addEventListener('click', () => { ui.tips.hide(); intents.sortBag(); });
  ui.tips.attach(sort, (into) => { tipTitle(into, 'Sort'); tipText(into, 'Weapons, armor from head to foot, then rings and the like. What you cannot use goes to the end.'); return true; }, 'left');
  const purse = coinRow(foot, 0, 'coins--purse');
  purse.el.setAttribute('role', 'status');

  const confirm = div('bag__ask', win.body);
  confirm.hidden = true;
  const question = textOf(div('bag__q', confirm));
  const row = div('bag__btns', confirm);
  const yes = h('button', 'btn btn--bad', row, { type: 'button' }), no = h('button', 'btn btn--plain', row, { type: 'button' });
  for (const b of [yes, no]) keepFocusOut(b);

  function wear(item: ItemInstance): void {
    const cls = state.classId, why = cls ? wearProblem(item, cls, state.me?.level ?? 1) : 'class';
    if (why) ui.g.bus.emit({ e: 'local:notice', text: why === 'level' ? `You need to be level ${item.req} for that` : 'Your class cannot use this', kind: 'error' });
    else { ui.tips.hide(); intents.equip(item.uid); }
  }
  function destroy(item: ItemInstance): void {
    ask({ text: `Destroy ${item.name}? This cannot be undone.`, yes: 'Destroy', no: 'Keep', bad: true, uid: item.uid, act: () => intents.destroyItem(item.uid) });
  }
  function sell(item: ItemInstance): void {
    const act = () => { ui.tips.hide(); intents.sell(item.uid); }, text = sellQuestion(item, verdictFor(ui, item));
    if (text) ask({ text, yes: `Sell for ${coinText(itemWorth(item))}`, no: 'Keep', bad: false, uid: item.uid, act }); else act();
  }
  function sellGood(def: GoodDef, n: number): void {
    const act = () => { ui.tips.hide(); intents.sell(def.id, n > 1 ? n : undefined); }, text = sellGoodQuestion(def, n);
    if (text) ask({ text, yes: `Sell for ${coinText(def.worth * n)}`, no: 'Keep', bad: false, act }); else act();
  }
  function ask(q: Question | null): void {
    asked = q;
    confirm.hidden = !q;
    foot.hidden = !!q;
    if (q) { question(q.text); yes.textContent = q.yes; no.textContent = q.no; yes.className = `btn ${q.bad ? 'btn--bad' : ''}`; }
    for (const c of cells) c.el.classList.toggle('is-doomed', !!q?.uid && c.item?.uid === q.uid);
  }
  yes.addEventListener('click', () => { const q = asked; ask(null); q?.act(); });
  no.addEventListener('click', () => ask(null));

  let coins = -1, dealt = -1, sells = false;
  ui.on('local:inventory', () => { dirty = true; });
  // Something for later may be for now.
  ui.on('level', () => { dirty = true; });
  return {
    update() {
      // What lies on the table is marked in here, and somebody may want what is in my stores.
      if (dealt !== (barter.open ? barter.version : -1)) { dealt = barter.open ? barter.version : -1; dirty = true; }
      // Over there a vendor takes iron and hides as well.
      if (sells !== (!AT_HOME && shop.open)) { sells = !sells; dirty = true; }
      if (!dirty || !win.open) return;
      dirty = false;
      const bag = state.inv?.bag ?? [];
      for (let i = 0; i < cells.length; i++) { cells[i]!.set(bag[i] ?? null); cells[i]!.el.classList.toggle('is-offered', barter.open && !!bag[i] && barter.offers(bag[i]!.uid)); }
      const kept = storesOf(state.inv?.goods ?? {}), kinds = [...carried(state.inv?.goods ?? {}), ...(barter.open || sells ? kept.flatMap(({ m, n }) => (GOODS[m.id] ? [{ def: GOODS[m.id]!, n }] : [])) : [])];
      while (piles.length < kinds.length) piles.push(pile());
      piles.forEach((c, i) => { const k = kinds[i]; c.set(k?.def ?? null, k?.n ?? 0); c.el.hidden = !k; c.el.classList.toggle('is-offered', barter.open && !!k && barter.countOf(k.def.id) > 0); });
      goods.hidden = kinds.length === 0;
      stores.hidden = kept.length === 0 || barter.open || sells;
      if (kept.length) { storesPic.className = `craft__pic ${goodIcon(kept.at(-1)!.m.id)}`; storesText(kept.length === 1 ? kept[0]!.m.name : `Stores: ${kept.length} materials`); storesN(String(kept.reduce((n, x) => n + x.n, 0))); }
      countText(bag.length === 0 ? 'No gear in here' : `${bag.length} of ${INVENTORY_SIZE} used`);
      sort.hidden = bag.length < 2;
      const now = state.inv?.coins ?? 0;
      purse.set(now);
      if (coins >= 0 && now !== coins && !ui.calm) animate(purse.el, [{ filter: 'brightness(1.5)', scale: 1.08 }, { filter: 'none', scale: 1 }], 320);
      coins = now;
      if (asked?.uid && !bag.some((i) => i.uid === asked!.uid)) ask(null);
    },
  };
}
