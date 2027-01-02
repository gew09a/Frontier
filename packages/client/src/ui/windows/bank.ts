import { AT_HOME, BANK_SIZE, type ItemInstance } from '@frontier/shared';
import type { BankView } from '../../contracts.ts';
import { div, textOf } from '../dom.ts';
import { refusal, type Move } from '../logic/bank.ts';
import type { Part, Ui } from '../ui.ts';
import type { Drag } from './drag.ts';
import { createItemCell } from './items.ts';

/** An answer to something I did here may still be on its way after I closed the window: that must not open it again. */
const ECHO_MS = 1500;
/** The bag and the storehouse answer one after the other. */
const PAIR_MS = 250;
/** Without an answer the item stops looking as if it were on its way. */
const ANSWER_MS = 2500;

export interface Bank extends Part {
  /** While a storehouse is open, a click in the bag puts the item in here. */
  readonly open: boolean;
  store(item: ItemInstance): void;
  /** Something from here was dropped into the bag. */
  fetch(item: ItemInstance): void;
}

/** The storehouse beside the bag. A click moves an item across; so does dragging it there. */
export function createBankWindow(ui: Ui, drag: Drag): Bank {
  const { state, intents } = ui.g;
  let mine = false, quiet = 0, moved = -Infinity, dirty = false, seen: BankView | null = null;
  const win = ui.windows.create({
    id: 'bank', title: AT_HOME ? 'Storehouse' : 'Storage', group: 'left',
    // The bag came with it and goes with it, unless it was open before.
    // What has come since the last picture has been answered, too: it was closed after it.
    onClose: () => { const now = performance.now(); if (away.size > 0) quiet = now + ECHO_MS; else if (now - moved < PAIR_MS) quiet = moved + PAIR_MS; if (seen && state.bank) { if (seen !== state.bank) dirty = true; seen = state.bank; } settle(); drag.cancel(); if (mine) ui.windows.toggle('bag', false); mine = false; },
  });
  const grid = div('bank', win.body);
  const cells = Array.from({ length: BANK_SIZE }, () => {
    const c = createItemCell(ui, grid, null, 'right', () => 'Click to take it out.');
    c.el.addEventListener('click', () => { if (c.item) go('withdraw', c.item, c.el); });
    drag.source(c, 'bank');
    return c;
  });
  const foot = div('bag__foot', win.body), count = textOf(div('', foot));
  div('', foot, AT_HOME ? 'Safe here in every settlement, whatever happens to the town.' : 'Safe here. You can get your things back in every place we hold.');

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

  // From the bag, anywhere onto the storehouse.
  drag.target({ el: win.el, takes: (_item, from) => win.open && from === 'bag', drop: (item, _from, cell) => go('deposit', item, cell.el) });

  ui.on('local:inventory', () => { if (away.size > 0) moved = performance.now(); settle(); });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') settle(); });

  return {
    get open() { return win.open; },
    store(item) { const el = ui.layers.windows.querySelector<HTMLElement>(`.win--bag [data-uid="${CSS.escape(item.uid)}"]`); go('deposit', item, el ?? grid); },
    fetch(item) { go('withdraw', item, grid.querySelector<HTMLElement>(`[data-uid="${CSS.escape(item.uid)}"]`) ?? grid); },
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
