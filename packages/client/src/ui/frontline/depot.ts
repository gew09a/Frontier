import { GOODS, type ItemInstance } from '@frontier/shared';
import { MATERIALS } from '@frontier/shared/crafts';
import { NO_ARMOURY, armouryText, goodFrom, hoursIn, nextPlot, type NodeId } from '@frontier/shared/frontline';
import { div, h, textOf } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';
import { createGoodCell, type GoodCell } from '../windows/goods.ts';
import { createItemCell, type ItemCell } from '../windows/items.ts';
import { PLOT, nodeName } from './words.ts';

/** So many of a good go across with one click; so long a piece of gear waits for the second one. */
const AT_ONCE = 5, SURE_MS = 3000, AWAY_M = 9;
/** What somebody has brought to a place of ours: material for its stores, spare gear for its soldiers. */
export function createDepotWindow(ui: Ui): Part {
  const { state, intents } = ui.g, win = ui.windows.create({ id: 'depot', title: 'The stores', group: 'left' });
  let npc = 0, node: NodeId | null = null, dirty = true, sure: { uid: string; until: number } | null = null;
  const say = (into: Element): ((v: string) => void) => textOf(div('depot__say', into));
  h('h3', 'mp__h', win.body, { text: 'For the stores' });
  const needs = say(win.body), goods = div('depot', win.body), noGoods = say(win.body);
  h('h3', 'mp__h', win.body, { text: 'For the soldiers' });
  const arms = say(win.body), gear = div('depot', win.body), noGear = say(win.body);
  const piles: GoodCell[] = [], pieces: ItemCell[] = [];
  const lot = (id: string, n: number): number => { const g = goodFrom(MATERIALS[id]!)!; return Math.min(AT_ONCE, Math.floor(n / g.pieces)) * g.pieces; };
  const pile = (i: number): GoodCell => piles[i] ??= (() => {
    const c = createGoodCell(ui, goods, 'right', (d, n) => { const g = goodFrom(MATERIALS[d.id]!)!, m = lot(d.id, n); return `${g.pieces === 1 ? 'One of them makes' : `${g.pieces} of them make`} one ${g.good}. ${m ? `Click: hand in ${m}.` : 'You have too few.'}`; });
    c.el.addEventListener('click', () => { if (!c.def) return; const m = lot(c.def.id, c.n); if (m) intents.give(npc, c.def.id, m); else ui.g.bus.emit({ e: 'local:notice', text: 'Too few of them to be worth carrying in', kind: 'error' }); });
    return c;
  })();
  const piece = (i: number): ItemCell => pieces[i] ??= (() => {
    const c = createItemCell(ui, gear, null, 'right', () => (c.item && sure?.uid === c.item.uid ? 'Click once more. You will not see it again.' : 'Click twice: a soldier will wear it.'));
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
      needs(`${there.length ? `There ${there.length === 1 && there[0]![1] === 1 ? 'is' : 'are'} ${there.map(([g, v]) => `${v} ${g}`).join(', ')}.` : 'There is nothing left in it.'} ${n?.yard !== undefined ? 'Whatever you bring now, the wagons roll sooner.' : next ? `They are at the ${PLOT[next]}, and use it up as they build.` : 'It feeds the soldiers and goes out with the wagons.'}`);
      const mats = Object.entries(inv.goods).filter(([id, v]) => v > 0 && MATERIALS[id] && goodFrom(MATERIALS[id]!) && GOODS[id]);
      mats.forEach(([id, v], i) => { const c = pile(i); c.set(GOODS[id]!, v); c.el.hidden = false; }); for (let i = mats.length; i < piles.length; i++) piles[i]!.el.hidden = true;
      noGoods(mats.length ? '' : 'You have nothing with you that they could use. Iron, wood, fibre and hides lie about in the country.');
      arms(armouryText(n?.arm ?? NO_ARMOURY, n?.gar ?? 0));
      const spare = inv.bag.filter((i: ItemInstance) => hoursIn(i) >= 0.01);
      spare.forEach((it, i) => { const c = piece(i); c.set(it); c.el.hidden = false; c.el.classList.toggle('is-sure', sure?.uid === it.uid); }); for (let i = spare.length; i < pieces.length; i++) pieces[i]!.el.hidden = true;
      noGear(spare.length ? '' : 'Nothing in your bag that would fit anybody. What the camp hands out they have themselves.');
    },
  };
}
