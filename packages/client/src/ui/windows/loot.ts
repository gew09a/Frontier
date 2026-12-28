import { GOODS, RARITY, type Goods, type ItemInstance } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import type { Toaster } from '../parts/toaster.ts';
import { goodIcon, iconClass, itemIcon } from '../icons/index.ts';
import { coinRow } from '../parts/coins.ts';
import type { Part, Ui } from '../ui.ts';
import { whereIs, type Whereabouts } from '../logic/loot.ts';
import { diffLine, itemTip, verdictFor } from './items.ts';

const WINDOW_MS = 9000;
/** Everything in it is on me already: there is nothing left to decide, and it gets out of the way. */
const WORN_MS = 1100;
/** Small change found within this time is added up on one card. As long as a toast stays. */
const PURSE_MS = 5000;

/**
 * What the corpse gave me. Between fights that is a window with "Wear" buttons; in a fight it
 * shrinks to toasts at the side, because nothing may cover the battle.
 */
export function createLoot(ui: Ui, toaster: Toaster): Part {
  const { state, intents } = ui.g;
  let closeAt = 0;
  const win = ui.windows.create({ id: 'loot', title: 'Loot', onClose: () => { closeAt = 0; ui.tips.hide(); } });
  const spoils = div('spoils', win.body);
  spoils.hidden = true;
  const list = div('loot', win.body);
  /** The window outlives a click in the bag, so every row follows the inventory. */
  const rows: { el: HTMLElement; refresh(): void; worn(): boolean }[] = [];
  /** Items announced by a loot event; anything else that turns up in the bag gets a toast. */
  const told = new Set<string>();
  let known: Set<string> | null = null;
  /** The bag update can beat its loot event by a few frames; wait a moment before announcing it. */
  const fresh: { item: ItemInstance; at: number }[] = [];

  const toast = (item: ItemInstance) => toaster.show((el) => {
    el.dataset.rarity = item.rarity;
    div(`toast__art ${itemIcon(item)}`, el);
    const t = div('toast__text', el);
    const n = div('toast__name', t, item.name);
    n.style.color = RARITY[item.rarity].color;
    div('toast__sub', t, diffLine(ui, item) || 'Added to your bag');
    if (verdictFor(ui, item) === 'better') div(`toast__up ${iconClass('gl', 'up')}`, el);
  });

  // ── Coins and odds and ends: every other corpse has some, so they share one card and add up ──
  let coins = 0, goods = new Map<string, number>(), until = 0;
  const drawSpoils = (el: HTMLElement) => {
    el.replaceChildren();
    if (coins > 0) coinRow(el, coins);
    for (const [id, n] of goods) {
      const b = div('spoils__k', el);
      div(`spoils__art ${goodIcon(id)}`, b);
      // A name helps the first time; in a row of five it would only be in the way.
      if (goods.size === 1 && n === 1) div('spoils__name', b, GOODS[id]?.name ?? id); else if (n > 1) div('spoils__n', b, String(n));
    }
  };
  const pocket = (c: number, g: Goods, inWindow: boolean) => {
    const now = performance.now();
    if (now > until) { coins = 0; goods = new Map(); }
    until = now + PURSE_MS;
    coins += c;
    for (const [id, n] of Object.entries(g)) goods.set(id, (goods.get(id) ?? 0) + n);
    if (inWindow) { spoils.hidden = false; drawSpoils(spoils); return; }
    toaster.show((el) => { el.classList.add('toast--spoils'); drawSpoils(div('spoils', el)); }, 'spoils');
  };

  const row = (item: ItemInstance) => {
    const el = div('loot__row', list);
    el.dataset.rarity = item.rarity;
    const cell = div('cell has-item', el);
    cell.dataset.rarity = item.rarity;
    div(`cell__art ${itemIcon(item)}`, cell);
    const t = div('loot__text', el);
    div('loot__name', t, item.name);
    const diff = div('loot__diff', t), end = div('loot__end', el);
    const wear = h('button', 'btn', null, { type: 'button', text: 'Wear' });
    keepFocusOut(wear);
    // The server decides; the row says "Worn" when the inventory does.
    wear.addEventListener('click', () => { wear.disabled = true; intents.equip(item.uid); });
    let was: Whereabouts = 'coming';
    const refresh = () => {
      const at = (was = whereIs(item.uid, state.inv, was));
      const v = verdictFor(ui, item);
      wear.disabled = false;
      // No large button under a step back: it reads like advice.
      wear.className = `btn ${v === 'better' ? '' : v === 'worse' ? 'btn--quiet' : 'btn--plain'}`;
      if (at === 'gone') end.replaceChildren(div('loot__worn is-gone', null, 'Gone'));
      else if (at === 'worn') end.replaceChildren(div('loot__worn', null, 'Worn'));
      else end.replaceChildren(...(v === 'no' ? [] : [wear]));
      diff.className = `loot__diff ${at === 'worn' || at === 'gone' ? '' : `is-${v === 'no' ? 'worse' : v}`}`;
      diff.textContent = at === 'worn' ? 'You are wearing this' : at === 'gone' ? 'No longer in your bag' : diffLine(ui, item) || 'Same as what you wear';
    };
    refresh();
    rows.push({ el, refresh, worn: () => was === 'worn' });
    ui.tips.attach(cell, (into) => { itemTip(into, ui, item, false, ''); return true; }, 'left');
  };

  win.el.addEventListener('pointerenter', () => { closeAt = Infinity; });
  win.el.addEventListener('pointerleave', () => { if (win.open) closeAt = performance.now() + 2500; });

  ui.on('loot', (ev) => {
    for (const i of ev.items) told.add(i.uid);
    // What I have just bought lies in the bag before me, and the end of a tale names its own reward.
    if (ev.from === 'shop') return;
    const fight = !!state.self?.combat, small = ev.from !== 'quest' && (!!ev.coins || !!ev.goods && Object.keys(ev.goods).length > 0);
    if (ev.items.length === 0 || fight) {
      for (const i of ev.items) toast(i);
      if (small) pocket(ev.coins ?? 0, ev.goods ?? {}, win.open && !fight);
      return;
    }
    if (!win.open) { list.replaceChildren(); rows.length = 0; spoils.hidden = true; }
    if (small) pocket(ev.coins ?? 0, ev.goods ?? {}, true);
    for (const i of ev.items) row(i);
    while (rows.length > 6) rows.shift()!.el.remove();
    win.setTitle(ev.from === 'quest' ? 'Reward' : ev.from === 'barter' ? 'From the trade' : 'Loot');
    ui.windows.toggle('loot', true);
    closeAt = performance.now() + WINDOW_MS;
  });
  // Refused, in a fight for example: the button may be tried again.
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') for (const r of rows) r.refresh(); });
  ui.on('local:inventory', () => {
    const inv = state.inv;
    if (!inv) return;
    for (const r of rows) r.refresh();
    if (win.open && spoils.hidden && rows.length > 0 && rows.every((r) => r.worn())) closeAt = Math.min(closeAt, performance.now() + WORN_MS);
    const now = new Set(inv.bag.map((i) => i.uid));
    for (const g of Object.values(inv.gear)) if (g) now.add(g.uid);
    // The bag as it was when I logged in is not news. Neither is taking something off.
    // What I fetch from the storehouse was mine already.
    if (known && !ui.windows.isOpen('bank') && !ui.windows.isOpen('shop')) for (const i of inv.bag) if (!known.has(i.uid) && !told.has(i.uid)) fresh.push({ item: i, at: performance.now() });
    known = now;
  });

  return {
    update(_dt, now) {
      while (fresh.length && now - fresh[0]!.at > 700) { const f = fresh.shift()!; if (!told.has(f.item.uid)) { told.add(f.item.uid); toast(f.item); } }
      if (win.open && now > closeAt && closeAt > 0) ui.windows.toggle('loot', false);
    },
  };
}
