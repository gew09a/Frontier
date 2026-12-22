import { canEquip, coinText, goodEntry, INVENTORY_SIZE, itemWorth, type GoodDef, type ItemInstance } from '@frontier/shared';
import { animate, div, h, keepFocusOut, textOf } from '../dom.ts';
import { carried, sellGoodQuestion, sellQuestion } from '../logic/money.ts';
import { coinRow } from '../parts/coins.ts';
import type { Drag } from '../parts/drag.ts';
import type { Eating } from '../parts/eating.ts';
import type { Part, Ui } from '../ui.ts';
import type { Bank } from './bank.ts';
import { createGoodCell, type GoodCell } from './goods.ts';
import { createItemCell } from './items.ts';

interface Question { text: string; yes: string; no: string; bad: boolean; /** The piece it is about. */ uid?: string; act(): void }

/**
 * B or I: the bag. A click wears a piece of gear, and eats or drinks a good. While a storehouse is
 * open it stores, and at a merchant's counter it sells. What I might regret is asked first.
 */
export function createBagWindow(ui: Ui, bank: Bank, shop: { readonly open: boolean }, eating: Eating, drag: Drag): Part {
  const { state, intents } = ui.g;
  let dirty = true;
  let asked: Question | null = null;
  const win = ui.windows.create({ id: 'bag', title: 'Bag', onOpen: () => { dirty = true; }, onClose: () => ask(null) });
  const grid = div('bag', win.body);
  const cells = Array.from({ length: INVENTORY_SIZE }, () => {
    const c = createItemCell(ui, grid, null, 'left', () => (shop.open ? 'Click to sell. Right-click to wear' : bank.open ? 'Click to store it. Right-click to wear' : 'Click to wear. Shift+click to destroy'));
    bank.carry(c, 'deposit');
    c.el.addEventListener('click', (e) => {
      const { item } = c;
      if (!item) return;
      if (shop.open) sell(item); else if (bank.open) bank.store(item); else if (e.shiftKey) ask({ text: `Destroy ${item.name}? This cannot be undone.`, yes: 'Destroy', no: 'Keep', bad: true, uid: item.uid, act: () => intents.destroyItem(item.uid) }); else wear(item);
    });
    c.el.addEventListener('contextmenu', () => { if (c.item) wear(c.item); });
    return c;
  });

  // ── Goods: as many squares as there are kinds ──
  const goods = div('bag bag--goods', win.body);
  const piles: GoodCell[] = [];
  const pile = (): GoodCell => {
    const c = createGoodCell(ui, goods, 'left', (d, n) => (shop.open ? `Click to sell one${n > 1 ? '. Shift+click to sell all' : ''}` : d.kind === 'junk' ? 'Any merchant takes it' : `Click to ${d.kind === 'food' ? 'eat' : 'drink'}. Drag it onto the bar`));
    c.el.addEventListener('click', (e) => { if (!c.def) return; if (shop.open) sellGood(c.def, e.shiftKey ? c.n : 1); else eating.use(c.def); });
    // Onto the action bar, by hand.
    drag.source(c.el, () => (c.def?.effect ? { entry: goodEntry(c.def.id), from: null } : null));
    return c;
  };

  const foot = div('bag__foot', win.body);
  const countText = textOf(div('bag__count', foot));
  const purse = coinRow(foot, 0, 'coins--purse');
  purse.el.setAttribute('role', 'status');

  const confirm = div('bag__ask', win.body);
  confirm.hidden = true;
  const question = textOf(div('bag__q', confirm));
  const row = div('bag__btns', confirm);
  const yes = h('button', 'btn btn--bad', row, { type: 'button' }), no = h('button', 'btn btn--plain', row, { type: 'button' });
  for (const b of [yes, no]) keepFocusOut(b);

  function wear(item: ItemInstance): void {
    const cls = state.classId;
    if (!cls) return;
    if (canEquip(item, cls)) { intents.equip(item.uid); ui.tips.hide(); } else ui.g.bus.emit({ e: 'local:notice', text: 'Your class cannot use this', kind: 'error' });
  }
  function sell(item: ItemInstance): void {
    const act = () => { ui.tips.hide(); intents.sell(item.uid); }, text = sellQuestion(item, state.inv?.gear[item.slot] ?? null, state.classId);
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

  let coins = -1;
  ui.on('local:inventory', () => { dirty = true; });
  return {
    update() {
      if (!dirty || !win.open) return;
      dirty = false;
      const bag = state.inv?.bag ?? [];
      for (let i = 0; i < cells.length; i++) cells[i]!.set(bag[i] ?? null);
      const kinds = carried(state.inv?.goods ?? {});
      while (piles.length < kinds.length) piles.push(pile());
      piles.forEach((c, i) => { const k = kinds[i]; c.set(k?.def ?? null, k?.n ?? 0); c.el.hidden = !k; });
      goods.hidden = kinds.length === 0;
      countText(bag.length === 0 ? 'No gear in here' : `${bag.length} of ${INVENTORY_SIZE} used`);
      const now = state.inv?.coins ?? 0;
      purse.set(now);
      if (coins >= 0 && now !== coins && !ui.calm) animate(purse.el, [{ filter: 'brightness(1.5)', scale: 1.08 }, { filter: 'none', scale: 1 }], 320);
      coins = now;
      if (asked?.uid && !bag.some((i) => i.uid === asked!.uid)) ask(null);
    },
  };
}
