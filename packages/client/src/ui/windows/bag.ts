import { canEquip, INVENTORY_SIZE, type ItemInstance } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import type { Bank } from './bank.ts';
import { createItemCell } from './items.ts';

/** B or I: the bag. Click wears an item, or stores it while a storehouse is open; Shift+click asks before destroying it. */
export function createBagWindow(ui: Ui, bank: Bank): Part {
  const { state, intents } = ui.g;
  let dirty = true;
  let doomed: ItemInstance | null = null;
  const win = ui.windows.create({ id: 'bag', title: 'Bag', onOpen: () => { dirty = true; }, onClose: () => ask(null) });
  const grid = div('bag', win.body);
  const cells = Array.from({ length: INVENTORY_SIZE }, () => {
    const c = createItemCell(ui, grid, null, 'left', () => (bank.open ? 'Click to store it. Right-click to wear.' : 'Click to wear. Shift+click to destroy.'));
    bank.carry(c, 'deposit');
    c.el.addEventListener('click', (e) => {
      if (!c.item) return;
      if (bank.open) bank.store(c.item); else if (e.shiftKey) ask(c.item); else wear(c.item);
    });
    c.el.addEventListener('contextmenu', () => { if (c.item) wear(c.item); });
    return c;
  });
  const foot = div('bag__foot', win.body);
  const count = div('bag__count', foot);
  const countText = textOf(count);

  const confirm = div('bag__ask', win.body);
  confirm.hidden = true;
  const question = textOf(div('bag__q', confirm));
  const row = div('bag__btns', confirm);
  const yes = h('button', 'btn btn--bad', row, { type: 'button', text: 'Destroy' }), no = h('button', 'btn btn--plain', row, { type: 'button', text: 'Keep' });
  for (const b of [yes, no]) keepFocusOut(b);

  function wear(item: ItemInstance): void {
    const cls = state.classId;
    if (!cls) return;
    if (canEquip(item, cls)) { intents.equip(item.uid); ui.tips.hide(); } else ui.g.bus.emit({ e: 'local:notice', text: 'Your class cannot use this', kind: 'error' });
  }
  function ask(item: ItemInstance | null): void {
    doomed = item;
    confirm.hidden = !item;
    foot.hidden = !!item;
    if (item) question(`Destroy ${item.name}? This cannot be undone.`);
    for (const c of cells) c.el.classList.toggle('is-doomed', !!item && c.item?.uid === item.uid);
  }
  yes.addEventListener('click', () => { if (doomed) intents.destroyItem(doomed.uid); ask(null); });
  no.addEventListener('click', () => ask(null));

  ui.on('local:inventory', () => { dirty = true; });
  return {
    update() {
      if (!dirty || !win.open) return;
      dirty = false;
      const bag = state.inv?.bag ?? [];
      for (let i = 0; i < cells.length; i++) cells[i]!.set(bag[i] ?? null);
      countText(bag.length === 0 ? 'Empty. Defeated enemies drop gear.' : `${bag.length} of ${INVENTORY_SIZE} used`);
      if (doomed && !bag.some((i) => i.uid === doomed!.uid)) ask(null);
    },
  };
}
