import { INVENTORY_SIZE, type ItemInstance } from '@frontier/shared';
import { nodesNear } from '@frontier/shared/crafts';
import { powerOf } from '@frontier/shared/frontline';
import { craftStore } from '../../game/craftStore.ts';
import { animate, div, h, keepFocusOut } from '../dom.ts';
import { goodIcon, iconClass, itemIcon } from '../icons/index.ts';
import { metres } from '../logic/compass.ts';
import { gainFor, playOf } from '../logic/gain.ts';
import { roleOf } from '../logic/gear.ts';
import { SLOT_NAME, offersFor, whereToGet, type Need, type Offer } from '../logic/workbench.ts';
import { pinnedRecipe } from '../parts/pinned.ts';
import type { Ui } from '../ui.ts';
import { itemTip } from '../windows/items.ts';
import { benchesNow } from './benches.ts';

/**
 * The bench as it opens in the second world ("FAR more visible and intuitive", the owner, 2 January): on the left what I can make now, lit, and below it what I am
 * still short of; on the right the one thing I have pointed at, what it takes, where to get what is missing, and one large button. What was made is put on right here.
 */
export interface Workbench { readonly el: HTMLElement; draw(): void; /** Enter: make it, or put on what has been made. */ act(): void; /** Opened anew: at the best there is. */ begin(): void; made(item: ItemInstance): void }
/** So far one is told where the nearest of something stands. */
const KNOWN_M = 420;
export function createWorkbench(ui: Ui, parent: HTMLElement, bench: () => number | null, busy: () => boolean, begun: () => void, close: () => void): Workbench {
  const { state, intents } = ui.g, el = div('wb', parent), left = div('wb__left', el), right = div('wb__right', el);
  let making: Offer | null = null, chosen: string | null = null, last: { uid: string; worn: boolean } | null = null, now: readonly Offer[] = [];
  const button = (into: HTMLElement, text: string, cls: string, go: () => void): HTMLButtonElement => { const b = h('button', `btn ${cls}`, into, { type: 'button', tabindex: '-1', text }); keepFocusOut(b); b.addEventListener('click', go); return b; };
  const nearest = (n: Need): { dx: number; dz: number } | null => {
    const me = state.me; if (!me || n.family === 'hide') return null; let best: { dx: number; dz: number } | null = null, least = Infinity;
    for (const q of nodesNear(state.zone ?? '', me.x, me.z, KNOWN_M)) { if (q.material.id !== n.id || !craftStore.grown(q.id)) continue; const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz); if (d < least) { least = d; best = { dx, dz }; } }
    return best;
  };
  /** How strong it is against what I wear there. */
  const powerLine = (i: ItemInstance): string => { const g = gainFor(i, state.inv ?? null, state.classId ?? 'warrior'); return `Power ${powerOf(g.strength)}${g.was === null || g.strength === g.was ? '' : `, yours has ${powerOf(g.was)}`}`; };
  const room = (): boolean => INVENTORY_SIZE - (state.inv?.bag.length ?? 0) > 0;
  const make = (o: Offer): void => {
    const npc = bench(); if (npc === null || !o.ready || busy() || !room()) return;
    last = null; making = o; begun(); ui.tips.hide(); intents.craft({ npc, trade: o.pattern.trade, pattern: o.pattern.id, of: o.of.id, cut: o.cut.id });
  };
  const wear = (): void => { if (last && !last.worn) { intents.equip(last.uid); last.worn = true; draw(); } };
  const row = (into: HTMLElement, o: Offer, on: boolean): void => {
    const b = h('button', `wb__row ${o.ready ? 'is-ready' : ''} ${on ? 'is-chosen' : ''}`, into, { type: 'button', tabindex: '-1' }); keepFocusOut(b); b.dataset.pattern = o.pattern.id;
    b.addEventListener('click', () => { chosen = o.pattern.id; last = null; draw(); });
    div(`wb__pic ${itemIcon(o.item)}`, b); const t = div('wb__rowText', b); div('wb__rowName', t, o.item.name.replace(/ of (the )?[A-Z].*$/, '')); div('wb__rowSub', t, `${SLOT_NAME[o.item.slot] ?? ''}. ${powerLine(o.item)}`);
    const bill = div('wb__bill', b); for (const l of o.needs) { const s = div(`wb__mini ${l.have < l.need ? 'is-short' : ''}`, bill); div(`wb__stuff ${goodIcon(l.id)}`, s); div('', s, `${Math.min(l.have, l.need)}/${l.need}`); }
    if (o.asked) div(`wb__asked ${iconClass('mk', 'goal')}`, b);
  };
  const drawDone = (item: ItemInstance): void => {
    const c = state.classId ?? 'warrior', worn = Object.values(state.inv?.gear ?? {}).some((i) => i?.uid === item.uid), g = gainFor(item, state.inv ?? null, c), better = !worn && g.then > g.mine;
    div('wb__doneHead', right, worn ? 'Equipped' : 'Done! You made this:'); const pic = div(`wb__big is-made ${itemIcon(item)}`, right); pic.dataset.rarity = item.rarity; ui.tips.attach(pic, (into) => { itemTip(into, ui, item, false, ''); return true; }, 'left');
    div('wb__name', right, item.name); div('wb__sub', right, `${SLOT_NAME[item.slot] ?? ''}. ${powerLine(item)}`);
    if (better) div('wb__gain', right, playOf(g, roleOf(c)) || 'Better than what you wear');
    const foot = div('wb__foot', right);
    if (better) button(foot, 'Equip', 'btn--big btn--go', wear).disabled = last?.worn === true;
    button(foot, 'Make something else', better ? 'btn--plain' : 'btn--big', () => { last = null; chosen = null; draw(); });
  };
  const drawOne = (o: Offer): void => {
    const c = state.classId ?? 'warrior', npc = bench(), g = gainFor(o.item, state.inv ?? null, c), working = busy(), pic = div(`wb__big ${itemIcon(o.item)}`, right); pic.dataset.rarity = o.item.rarity; ui.tips.attach(pic, (into) => { itemTip(into, ui, o.item, false, ''); return true; }, 'left');
    div('wb__name', right, o.item.name); div('wb__sub', right, `${SLOT_NAME[o.item.slot] ?? ''}. ${powerLine(o.item)}`);
    if (o.gain > 0) div('wb__gain', right, playOf(g, roleOf(c)) || 'Better than what you wear');
    div('wb__h', right, 'You need'); const bill = div('wb__needs', right);
    for (const l of o.needs) {
      const ok = l.have >= l.need, r = div(`wb__need ${ok ? 'is-ok' : 'is-short'}`, bill); div(`wb__needPic ${goodIcon(l.id)}`, r); const t = div('wb__needText', r); div('wb__needName', t, l.name); div('wb__needN', r, `${Math.min(l.have, l.need)} / ${l.need}`);
      if (!ok) { const [name, ...rest] = whereToGet(l, nearest(l)).split(': '); if (rest.length) { const s = rest.join(': '); div('wb__where', t, name ? `${s[0]!.toUpperCase()}${s.slice(1)}` : s); } }
    }
    const foot = div('wb__foot', right), b = button(foot, working ? 'Crafting…' : 'Craft', 'btn--big btn--go wb__make', () => make(o)); b.disabled = working || !o.ready || npc === null || !room(); if (working) b.classList.add('is-busy');
    const me = state.me, home = me ? benchesNow(state).map((q) => Math.hypot(q.x - me.x, q.z - me.z)).sort((x, y) => x - y)[0] : undefined;
    const why = working ? '' : !o.ready ? 'You don\'t have enough materials yet.' : npc === null ? `You have everything. Go to a crafting bench${home === undefined ? '' : ` (${metres(home)} away)`}.` : !room() ? 'Your bag is full.' : '';
    if (why) div('wb__why', foot, why);
    if (!o.ready && o.needs.some((l) => l.have < l.need && l.family !== 'hide')) button(foot, 'Show me the way', '', () => { pinnedRecipe.set({ pattern: o.pattern.id, of: o.of.id, cut: o.cut.id }); close(); });
  };
  function draw(): void {
    const c = state.classId, inv = state.inv; left.replaceChildren(); right.replaceChildren(); if (!c || !inv) return;
    now = offersFor(c, inv, state.crafts, state.tales.log);
    const done = last && [...inv.bag, ...Object.values(inv.gear)].find((i) => i?.uid === last!.uid), one = now.find((o) => o.pattern.id === chosen) ?? now[0]; chosen = one?.pattern.id ?? null;
    const ready = now.filter((o) => o.ready), rest = now.filter((o) => !o.ready), scroll = div('wb__list', left);
    div('wb__h', scroll, ready.length ? 'You can make this now' : 'Nothing to make yet: gather materials first'); for (const o of ready) row(scroll, o, !done && o === one);
    if (rest.length) { div('wb__h is-dim', scroll, 'Needs more materials'); for (const o of rest) row(scroll, o, !done && o === one); }
    if (done) drawDone(done); else if (one) drawOne(one); else div('wb__why', right, 'Everything you wear is as good as what you can make from the materials you know. Better materials make better gear.');
  }
  return {
    el, draw,
    act() { if (last && !last.worn) { wear(); return; } const o = now.find((q) => q.pattern.id === chosen); if (o && !last) make(o); },
    begin() { last = null; chosen = null; },
    made(item) { last = { uid: item.uid, worn: false }; if (making && pinnedRecipe.is({ pattern: making.pattern.id, of: making.of.id, cut: making.cut.id })) pinnedRecipe.set(null); making = null; if (!ui.calm) animate(right, [{ filter: 'brightness(1.8)' }, { filter: 'none' }], 520); },
  };
}
