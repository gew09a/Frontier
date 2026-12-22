import { BANK_SIZE, type ItemInstance } from '@frontier/shared';
import type { BankView } from '../../contracts.ts';
import { div, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { isDrag, refusal, type Move } from '../logic/bank.ts';
import type { Part, Ui } from '../ui.ts';
import { createItemCell, type ItemCell } from './items.ts';

/** An answer to something I did here may still be on its way after I closed the window: that must not open it again. */
const ECHO_MS = 1500;
/** Without an answer the item stops looking as if it were on its way. */
const ANSWER_MS = 2500;

export interface Bank extends Part {
  /** While a storehouse is open, a click in the bag puts the item in here. */
  readonly open: boolean;
  store(item: ItemInstance): void;
  /** Makes a cell of the bag something that can be dragged over. */
  carry(cell: ItemCell, move: Move): void;
}

/** The storehouse beside the bag. A click moves an item across; so does dragging it there. */
export function createBankWindow(ui: Ui): Bank {
  const { state, intents } = ui.g;
  let mine = false, quiet = 0, dirty = false, seen: BankView | null = null;
  const win = ui.windows.create({
    id: 'bank', title: 'Storehouse', group: 'left',
    // The bag came with it and goes with it, unless it was open before.
    onClose: () => { if (away.size > 0) quiet = performance.now() + ECHO_MS; settle(); drop(); if (mine) ui.windows.toggle('bag', false); mine = false; },
  });
  const grid = div('bank', win.body);
  const cells = Array.from({ length: BANK_SIZE }, () => {
    const c = createItemCell(ui, grid, null, 'right', () => 'Click to take it out.');
    c.el.addEventListener('click', () => { if (c.item) go('withdraw', c.item, c.el); });
    carry(c, 'withdraw');
    return c;
  });
  const foot = div('bag__foot', win.body), count = textOf(div('', foot));
  div('', foot, 'Safe here in every settlement, whatever happens to the town.');

  /** Items on their way across, by uid. Dimmed until the server has answered. */
  const away = new Map<string, { el: HTMLElement; until: number }>();
  const settle = () => { for (const a of away.values()) a.el.classList.remove('is-away'); away.clear(); };
  function go(move: Move, item: ItemInstance, el: HTMLElement): void {
    if (!win.open || away.has(item.uid)) return;
    const why = refusal(move, state.inv?.bag.length ?? 0, seen?.items.length ?? 0, seen?.size ?? BANK_SIZE);
    if (why) { ui.g.bus.emit({ e: 'local:notice', text: why, kind: 'error' }); return; }
    ui.tips.hide();
    el.classList.add('is-away');
    away.set(item.uid, { el, until: performance.now() + ANSWER_MS });
    intents.bank(move, item.uid);
  }

  // ── Dragging ──
  const ghost = div('cell has-item dragged', ui.layers.over), art = div('cell__art', ghost);
  ghost.hidden = true;
  let held: { cell: ItemCell; move: Move; x: number; y: number; on: boolean } | null = null, swallow = false;
  const target = (move: Move) => ui.layers.windows.querySelector<HTMLElement>(move === 'deposit' ? '.win--bank' : '.win--bag');
  const over = (e: PointerEvent, move: Move) => { const t = target(move); return !!t && !t.hidden && t.contains(document.elementFromPoint(e.clientX, e.clientY)); };
  function drop(): void {
    if (held) { target(held.move)?.classList.remove('is-target'); held.cell.el.classList.remove('is-away'); }
    held = null;
    ghost.hidden = true;
  }
  function carry(cell: ItemCell, move: Move): void {
    const { el } = cell;
    el.addEventListener('pointerdown', (e) => {
      swallow = false;
      if (e.button !== 0 || !win.open || !cell.item) return;
      held = { cell, move, x: e.clientX, y: e.clientY, on: false };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (held?.cell !== cell || !cell.item) return;
      if (!held.on) {
        if (!isDrag(e.clientX - held.x, e.clientY - held.y)) return;
        held.on = true;
        el.classList.add('is-away');
        ui.tips.hide();
        art.className = `cell__art ${iconClass('it', cell.item.base)}`;
        ghost.dataset.rarity = cell.item.rarity;
        ghost.hidden = false;
      }
      ghost.style.transform = `translate(${Math.round(e.clientX / ui.scale) - 22}px,${Math.round(e.clientY / ui.scale) - 22}px)`;
      target(move)?.classList.toggle('is-target', over(e, move));
    });
    const end = (e: PointerEvent, done: boolean) => {
      if (held?.cell !== cell) return;
      const { on } = held, item = cell.item;
      // The browser sends a click after the drop as well. That one has had its say.
      swallow = on;
      const there = done && on && item !== null && over(e, move);
      drop();
      if (there) go(move, item, el);
    };
    el.addEventListener('pointerup', (e) => end(e, true));
    el.addEventListener('pointercancel', (e) => end(e, false));
    el.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopImmediatePropagation(); } }, true);
  }

  ui.on('local:inventory', () => { settle(); });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') settle(); });

  return {
    get open() { return win.open; },
    store(item) { const el = ui.layers.windows.querySelector<HTMLElement>(`.win--bag [data-uid="${CSS.escape(item.uid)}"]`); go('deposit', item, el ?? grid); },
    carry,
    update(_dt, now) {
      // Compared by reference: opened, changed, and closed are all a new value.
      const b = state.bank;
      if (b !== seen) {
        const was = seen;
        seen = b;
        dirty = true;
        settle();
        if (!b) ui.windows.toggle('bank', false);
        else if (!win.open && (now > quiet || !was)) {
          mine = !ui.windows.isOpen('bag');
          // The storehouse last, so that Esc closes it first and takes the bag along.
          ui.windows.toggle('bag', true);
          ui.windows.toggle('bank', true);
        }
      }
      for (const [uid, a] of away) if (now > a.until) { a.el.classList.remove('is-away'); away.delete(uid); }
      if (!dirty || !win.open) return;
      dirty = false;
      const items = seen?.items ?? [], size = seen?.size ?? BANK_SIZE;
      for (let i = 0; i < cells.length; i++) { cells[i]!.set(items[i] ?? null); cells[i]!.el.hidden = i >= size; }
      count(items.length === 0 ? 'Empty. Click an item in your bag to store it.' : `${items.length} of ${size} used. Click or drag to move items.`);
    },
  };
}
