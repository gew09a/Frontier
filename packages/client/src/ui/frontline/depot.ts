import { GOODS, type ItemInstance } from '@frontier/shared';
import { MATERIALS } from '@frontier/shared/crafts';
import { NO_ARMOURY, armouryText, asGood, hoursIn, nextPlot, type NodeId } from '@frontier/shared/frontline';
import { div, h, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { createGoodCell, type GoodCell } from '../windows/goods.ts';
import { createItemCell, type ItemCell } from '../windows/items.ts';
import { PLOT, nodeName } from './words.ts';

/** So many of a good go across with one click; so long a piece of gear waits for the second one. */
const AT_ONCE = 5, SURE_MS = 8000, AWAY_M = 9;
/** What somebody has brought to a place of ours: material for its stores, spare gear for its soldiers. */
export function createDepotWindow(ui: Ui): Part {
  const { state, intents } = ui.g, win = ui.windows.create({ id: 'depot', title: 'Stores', group: 'left' });
  let npc = 0, node: NodeId | null = null, dirty = true, sure: { uid: string; until: number } | null = null;
  const say = (into: Element): ((v: string) => void) => textOf(div('depot__say', into));
  h('h3', 'mp__h', win.body, { text: 'Materials' });
  const needs = say(win.body), goods = div('depot', win.body), noGoods = say(win.body);
  h('h3', 'mp__h', win.body, { text: 'Gear for the soldiers' });
  const arms = say(win.body), gear = div('depot', win.body), noGear = say(win.body);
  const piles: GoodCell[] = [], pieces: ItemCell[] = [];
  const lot = (id: string, n: number): number => { const g = asGood(id, MATERIALS[id])!; return Math.min(AT_ONCE, Math.floor(n / g.pieces)) * g.pieces; };
  const pile = (i: number): GoodCell => piles[i] ??= (() => {
    const c = createGoodCell(ui, goods, 'right', (d, n) => { const g = asGood(d.id, MATERIALS[d.id])!, m = lot(d.id, n); return `${g.pieces === 1 ? '1 piece gives' : `${g.pieces} pieces give`} 1 ${g.good}. ${m ? `Click to hand in ${m}.` : 'You don\'t have enough.'}`; });
    c.el.addEventListener('click', () => { if (!c.def) return; const m = lot(c.def.id, c.n); if (m) intents.give(npc, c.def.id, m); else ui.g.bus.emit({ e: 'local:notice', text: 'You don\'t have enough to hand in', kind: 'error' }); });
    return c;
  })();
  const piece = (i: number): ItemCell => pieces[i] ??= (() => {
    const c = createItemCell(ui, gear, null, 'right', () => (c.item && sure?.uid === c.item.uid ? 'Click again to confirm. You won\'t get it back.' : 'Double-click to give it to a soldier.'));
    c.el.addEventListener('click', () => { if (!c.item) return; const now = performance.now(); if (sure?.uid === c.item.uid && now < sure.until) { intents.spare(npc, c.item.uid); sure = null; } else sure = { uid: c.item.uid, until: now + SURE_MS }; dirty = true; });
    return c;
  })();
  ui.on('local:depot', (ev) => { npc = ev.npc; node = ev.node as NodeId; dirty = true; ui.windows.toggle('depot', true); });
  ui.on('local:inventory', () => { dirty = true; }); ui.on('local:front', () => { dirty = true; });
  return {
    update(_dt, now) {
      if (!win.open || !node) return;
      const e = state.entities.get(npc), { me, inv } = state;
      if (!me || me.state === 'dead' || !e || Math.hypot(e.x - me.x, e.z - me.z) > AWAY_M) { ui.windows.toggle('depot', false); return; }
      if (sure && now > sure.until) { sure = null; dirty = true; }
      if (!dirty || !inv || !state.front) return;
      dirty = false;
      const n = state.front?.nodes.get(node), next = n ? nextPlot(n.plots) : null, there = Object.entries(n?.goods ?? {});
      win.setTitle(nodeName(node));
      needs(`${there.length ? `In store: ${there.map(([g, v]) => `${v} ${g}`).join(', ')}.` : 'The stores are empty.'} ${n?.yard !== undefined ? 'If you hand in materials now, the wagons will leave sooner.' : next ? `The builders are working on the ${PLOT[next]} and need materials.` : 'Supplies are used for soldiers and wagons.'}`);
      const mats = Object.entries(inv.goods).filter(([id, v]) => v > 0 && asGood(id, MATERIALS[id]) && GOODS[id]);
      mats.forEach(([id, v], i) => { const c = pile(i); c.set(GOODS[id]!, v); c.el.hidden = false; }); for (let i = mats.length; i < piles.length; i++) piles[i]!.el.hidden = true;
      noGoods(mats.length ? '' : 'You don\'t have any materials to hand in. Gather iron, wood and fiber, or hunt for hides, meat and bone.');
      arms(armouryText(n?.arm ?? NO_ARMOURY, n?.gar ?? 0));
      const spare = inv.bag.filter((i: ItemInstance) => hoursIn(i) >= 0.01);
      spare.forEach((it, i) => { const c = piece(i); c.set(it); c.el.hidden = false; c.el.classList.toggle('is-sure', sure?.uid === it.uid); }); for (let i = spare.length; i < pieces.length; i++) pieces[i]!.el.hidden = true;
      noGear(spare.length ? '' : 'You don\'t have any gear to hand in. The soldiers can\'t use basic gear.');
    },
  };
}
