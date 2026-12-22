import { canEquip, RARITY, type ItemInstance } from '@frontier/shared';
import { animate, div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { compareItems, STAT_NAMES, statText, verdict } from '../logic/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import { whereIs, type Whereabouts } from '../logic/loot.ts';
import { itemTip } from './items.ts';

const WINDOW_MS = 9000, TOAST_MS = 5200, MAX_TOASTS = 4;

const diffLine = (ui: Ui, item: ItemInstance): string => compareItems(item, ui.g.state.inv?.gear[item.slot] ?? null).slice(0, 3).map(({ k, d }) => `${statText(k, d)} ${STAT_NAMES[k]}`).join(', ');

/**
 * What the corpse gave me. Between fights that is a window with "Wear" buttons; in a fight it
 * shrinks to toasts at the side, because nothing may cover the battle.
 */
export function createLoot(ui: Ui): Part {
  const { state, intents } = ui.g;
  let closeAt = 0;
  const win = ui.windows.create({ id: 'loot', title: 'Loot', onClose: () => { closeAt = 0; ui.tips.hide(); } });
  const list = div('loot', win.body);
  /** The window outlives a click in the bag, so every row follows the inventory. */
  const rows: { el: HTMLElement; refresh(): void }[] = [];
  const stack = div('toasts', ui.layers.dock);
  const toasts: { el: HTMLElement; until: number }[] = [];
  /** Items announced by a loot event; anything else that turns up in the bag gets a toast. */
  const told = new Set<string>();
  let known: Set<string> | null = null;
  /** The bag update can beat its loot event by a few frames; wait a moment before announcing it. */
  const fresh: { item: ItemInstance; at: number }[] = [];

  const toast = (item: ItemInstance) => {
    const el = div('toast', stack);
    el.dataset.rarity = item.rarity;
    div(`toast__art ${iconClass('it', item.base)}`, el);
    const t = div('toast__text', el);
    const n = div('toast__name', t, item.name);
    n.style.color = RARITY[item.rarity].color;
    div('toast__sub', t, diffLine(ui, item) || 'Added to your bag');
    if (verdict(item, state.inv?.gear[item.slot] ?? null) === 'better') div(`toast__up ${iconClass('gl', 'up')}`, el);
    animate(el, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '40px 0' }, { opacity: 1, translate: '0 0' }], 180);
    toasts.push({ el, until: performance.now() + TOAST_MS });
    if (toasts.length > MAX_TOASTS) toasts.shift()!.el.remove();
  };

  const row = (item: ItemInstance) => {
    const el = div('loot__row', list);
    el.dataset.rarity = item.rarity;
    const cell = div('cell has-item', el);
    cell.dataset.rarity = item.rarity;
    div(`cell__art ${iconClass('it', item.base)}`, cell);
    const t = div('loot__text', el);
    div('loot__name', t, item.name);
    const diff = div('loot__diff', t), end = div('loot__end', el);
    const wear = h('button', 'btn', null, { type: 'button', text: 'Wear' });
    keepFocusOut(wear);
    // The server decides; the row says "Worn" when the inventory does.
    wear.addEventListener('click', () => { wear.disabled = true; intents.equip(item.uid); });
    const usable = state.classId !== null && canEquip(item, state.classId);
    let was: Whereabouts = 'coming';
    const refresh = () => {
      const at = (was = whereIs(item.uid, state.inv, was));
      const v = verdict(item, state.inv?.gear[item.slot] ?? null);
      wear.disabled = false;
      wear.className = `btn ${v === 'better' ? '' : 'btn--plain'}`;
      if (at === 'gone') end.replaceChildren(div('loot__worn is-gone', null, 'Gone'));
      else if (at === 'worn') end.replaceChildren(div('loot__worn', null, 'Worn'));
      else end.replaceChildren(...(usable ? [wear] : []));
      diff.className = `loot__diff ${at === 'worn' || at === 'gone' ? '' : `is-${v}`}`;
      diff.textContent = at === 'worn' ? 'You are wearing this' : at === 'gone' ? 'No longer in your bag' : diffLine(ui, item) || 'Same as what you wear';
    };
    refresh();
    rows.push({ el, refresh });
    ui.tips.attach(cell, (into) => { itemTip(into, ui, item, false, ''); return true; }, 'left');
  };

  win.el.addEventListener('pointerenter', () => { closeAt = Infinity; });
  win.el.addEventListener('pointerleave', () => { if (win.open) closeAt = performance.now() + 2500; });

  ui.on('loot', (ev) => {
    if (ev.items.length === 0) return;
    for (const i of ev.items) told.add(i.uid);
    if (state.self?.combat) { for (const i of ev.items) toast(i); return; }
    if (!win.open) { list.replaceChildren(); rows.length = 0; }
    for (const i of ev.items) row(i);
    while (rows.length > 6) rows.shift()!.el.remove();
    ui.windows.toggle('loot', true);
    closeAt = performance.now() + WINDOW_MS;
  });
  ui.on('local:inventory', () => {
    const inv = state.inv;
    if (!inv) return;
    for (const r of rows) r.refresh();
    const now = new Set(inv.bag.map((i) => i.uid));
    for (const g of Object.values(inv.gear)) if (g) now.add(g.uid);
    // The bag as it was when I logged in is not news. Neither is taking something off.
    if (known) for (const i of inv.bag) if (!known.has(i.uid) && !told.has(i.uid)) fresh.push({ item: i, at: performance.now() });
    known = now;
  });

  return {
    update(_dt, now) {
      while (fresh.length && now - fresh[0]!.at > 700) { const f = fresh.shift()!; if (!told.has(f.item.uid)) { told.add(f.item.uid); toast(f.item); } }
      if (toasts.length && now > toasts[0]!.until) {
        const t = toasts.shift()!;
        const a = t.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
        a.onfinish = () => t.el.remove();
      }
      if (win.open && now > closeAt && closeAt > 0) ui.windows.toggle('loot', false);
    },
  };
}
