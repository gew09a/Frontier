import { canEquip, itemWorth, RARITY, type GearSlot, type ItemInstance } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { compareItems, STAT_KEYS, STAT_NAMES, statText, verdict } from '../logic/tooltip.ts';
import { tipFacts, tipText, tipTitle } from '../parts/tooltip.ts';
import type { Ui } from '../ui.ts';
import { tipCoins } from './goods.ts';

export const SLOT_NAMES: Readonly<Record<GearSlot, string>> = { weapon: 'Weapon', armor: 'Armor', trinket: 'Trinket' };
const RARITY_NAMES = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' } as const;

/** "+4 Power, −2 Armor": what putting it on would change, in a line. */
export const diffLine = (ui: Ui, item: ItemInstance): string => compareItems(item, ui.g.state.inv?.gear[item.slot] ?? null).slice(0, 3).map(({ k, d }) => `${statText(k, d)} ${STAT_NAMES[k]}`).join(', ');
/** The same with its colour, for a list. */
export function drawDiff(el: HTMLElement, ui: Ui, item: ItemInstance): void {
  el.className = `loot__diff is-${verdict(item, ui.g.state.inv?.gear[item.slot] ?? null)}`;
  el.textContent = diffLine(ui, item) || 'Same as what you wear';
}

/** Item tooltip: what it is, what it gives, and what would change if you put it on. `price`: what somebody asks for it; otherwise it says what they would pay. */
export function itemTip(into: HTMLElement, ui: Ui, item: ItemInstance, worn: boolean, hint: string, price?: number): void {
  into.dataset.rarity = item.rarity;
  tipTitle(into, item.name, RARITY[item.rarity].color);
  tipFacts(into, [`${RARITY_NAMES[item.rarity]} ${SLOT_NAMES[item.slot].toLowerCase()}`, `Item level ${item.ilvl}`]);
  const list = div('tip__stats', into);
  for (const k of STAT_KEYS) {
    const v = item.stats[k];
    if (v) h('div', '', list, { text: `${statText(k, v)} ${STAT_NAMES[k]}` });
  }
  if (!worn) {
    const cur = ui.g.state.inv?.gear[item.slot] ?? null;
    const diffs = compareItems(item, cur);
    tipText(into, cur ? `Instead of ${cur.name}` : 'You have nothing in this slot', 'tip__vs');
    if (diffs.length === 0) tipText(into, 'No change', 'is-dim');
    else {
      const cmp = div('tip__stats', into);
      for (const { k, d } of diffs) h('div', d > 0 ? 'is-up' : 'is-down', cmp, { text: `${statText(k, d)} ${STAT_NAMES[k]}` });
    }
  }
  tipCoins(into, price === undefined ? 'Sells for' : 'Costs', price ?? itemWorth(item));
  const cls = ui.g.state.classId;
  if (cls && !canEquip(item, cls)) tipText(into, 'Your class cannot use this', 'is-warn');
  else if (hint) tipText(into, hint, 'is-dim');
}

export interface ItemCell { el: HTMLButtonElement; set(item: ItemInstance | null): void; readonly item: ItemInstance | null }

/** One square holding at most one item. */
export function createItemCell(ui: Ui, parent: Element, slot: GearSlot | null, side: 'left' | 'right', hint: (i: ItemInstance) => string, price?: (i: ItemInstance) => number): ItemCell {
  const el = h('button', 'cell', parent, { type: 'button', tabindex: '-1' });
  keepFocusOut(el);
  if (slot) div(`cell__ghost ${iconClass('sl', slot)}`, el);
  const art = div('cell__art ic', el);
  const mark = div('cell__mark ic', el);
  mark.hidden = true;
  let item: ItemInstance | null = null;
  ui.tips.attach(el, (into) => {
    delete into.dataset.rarity;
    if (item) itemTip(into, ui, item, slot !== null, hint(item), price?.(item));
    else if (slot) { tipTitle(into, SLOT_NAMES[slot]); tipText(into, 'Empty', 'is-dim'); } else return false;
    return true;
  }, side);
  return {
    el,
    get item() { return item; },
    set(next) {
      item = next;
      if (next) el.dataset.uid = next.uid; else delete el.dataset.uid;
      el.classList.toggle('has-item', !!next);
      art.className = next ? `cell__art ${iconClass('it', next.base)}` : 'cell__art ic';
      if (next) { el.dataset.rarity = next.rarity; el.setAttribute('aria-label', next.name); } else { delete el.dataset.rarity; el.setAttribute('aria-label', slot ? `${SLOT_NAMES[slot]}: empty` : 'Empty'); }
      const v = next && !slot ? verdict(next, ui.g.state.inv?.gear[next.slot] ?? null) : 'even';
      mark.hidden = v !== 'better';
      if (v === 'better') mark.className = `cell__mark ${iconClass('gl', 'up')}`;
    },
  };
}
