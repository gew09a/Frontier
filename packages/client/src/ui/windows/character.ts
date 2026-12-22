import { armorMitigation, CLASSES, GEAR_SLOTS, type GearSlot } from '@frontier/shared';
import { div, h, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { amount, percent } from '../logic/format.ts';
import type { Part, Ui } from '../ui.ts';
import { createItemCell, SLOT_NAMES, type ItemCell } from './items.ts';

/** C: who I am, what I wear, what it adds up to. */
export function createCharacterWindow(ui: Ui): Part {
  const { state, intents } = ui.g;
  let dirty = true;
  const win = ui.windows.create({ id: 'character', title: 'Character', group: 'left', onOpen: () => { dirty = true; } });
  const who = div('who', win.body);
  const emblem = div('who__emblem ic', who);
  const whoText = div('who__text', who);
  const name = textOf(div('who__name', whoText)), role = textOf(div('who__role', whoText));

  const gear = div('gear', win.body);
  const cells = {} as Record<GearSlot, { cell: ItemCell; name: HTMLElement; sub: Writer<string> }>;
  for (const slot of GEAR_SLOTS) {
    const row = div('gear__row', gear);
    const cell = createItemCell(ui, row, slot, 'right', () => 'Click to take off');
    cell.el.classList.add('cell--big');
    const t = div('gear__text', row);
    const n = div('gear__name', t);
    const take = () => { if (cell.item) intents.unequip(slot); };
    cell.el.addEventListener('click', take);
    cell.el.addEventListener('contextmenu', take);
    cells[slot] = { cell, name: n, sub: textOf(div('gear__sub', t)) };
  }

  const stats = div('stats', win.body);
  const stat = (label: string, why: string) => {
    const row = div('stats__row', stats);
    h('span', 'stats__k', row, { text: label });
    const v = textOf(h('span', 'stats__v', row));
    const note = textOf(div('stats__note', row, why));
    note(why);
    return { v, note };
  };
  const hp = stat('Health', ''), power = stat('Power', 'Raises all damage and healing'), armor = stat('Armor', ''), crit = stat('Critical chance', 'Critical hits deal 75% more damage');

  ui.on('local:inventory', () => { dirty = true; });
  ui.on('level', () => { dirty = true; });
  let next = 0;
  return {
    update(_dt, now) {
      if (!win.open || (!dirty && now < next)) return;
      next = now + 250;
      const me = state.me, self = state.self, cls = state.classId;
      if (!me || !self || !cls) return;
      name(me.name);
      role(`Level ${me.level} ${CLASSES[cls].name}`);
      hp.v(amount(me.maxHp));
      hp.note(me.hp >= me.maxHp ? 'Unhurt' : `${amount(me.hp)} right now`);
      power.v(amount(self.stats.power));
      armor.v(amount(self.stats.armor));
      armor.note(`Blocks ${Math.round(armorMitigation(self.stats.armor, me.level) * 100)}% of physical hits from level ${me.level} enemies`);
      crit.v(percent(self.stats.crit));
      if (!dirty) return;
      dirty = false;
      emblem.className = `who__emblem ${iconClass('cl', cls)}`;
      for (const slot of GEAR_SLOTS) {
        const item = state.inv?.gear[slot] ?? null, c = cells[slot];
        c.cell.set(item);
        c.name.textContent = item ? item.name : 'Empty';
        if (item) c.name.dataset.rarity = item.rarity; else delete c.name.dataset.rarity;
        c.name.classList.toggle('is-empty', !item);
        c.sub(item ? `${SLOT_NAMES[slot]}, item level ${item.ilvl}` : SLOT_NAMES[slot]);
      }
    },
  };
}
