import { BEST_STUFF, FRONT_PLAN, LINED, MARK_FAILS, MARK_LIST, MARK_TAKES, MARKS, PART_NAMES, RARE, bestBill, canCarry, isCrude, loreOf, markProblem, marksWorn, whereRare, type MarkDef, type MarkPart } from '@frontier/shared/frontline';
import { GEAR_SLOTS, emptyGear, type ClassId, type ItemInstance } from '@frontier/shared';
import { materialOf } from '@frontier/shared/crafts';
import { animate, div, h, keepFocusOut } from '../dom.ts';
import { goodIcon } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import { createItemCell, type ItemCell } from './items.ts';

/**
 * The page of marks, among the trades (K): every mark there is, what it does and what it costs, what it is made of and where people say
 * that is found; and at a bench, onto what. Of what nobody has told me yet it says only that there is something.
 */
export interface MarksPage { readonly el: HTMLElement; draw(): void; act(): void; show(id: string): void }
const PARTS: readonly MarkPart[] = ['weapon', 'chest', 'feet', 'lining'];
/** What it does on this many pieces: a lining is shown as the whole set. */
export const sayMark = (m: MarkDef, c: ClassId, n = m.part === 'lining' ? LINED : 1): { up: string; down: string } => ({ up: m.gives(c, n), down: m.costs(c, n) });

export function createMarksPage(ui: Ui, parent: Element, bench: () => number | null, busy: () => boolean, begin: () => void): MarksPage {
  const { state, intents } = ui.g, el = div('craft marks', parent);
  let pick: string | null = null, uid: string | null = null, shown: string | null = null;
  const left = div('craft__left marks__left', el), mid = div('craft__mid', el), right = div('craft__right', el), things = div('marks__things', right), what = div('craft__thing marks__what', right), foot = div('craft__foot', right);
  const go = h('button', 'btn btn--big craft__make', foot, { type: 'button', tabindex: '-1' }), note = div('craft__note', foot);
  keepFocusOut(go);
  const cells: ItemCell[] = [];
  const cell = (i: number): ItemCell => cells[i] ??= ((): ItemCell => { const c = createItemCell(ui, things, null, 'left', () => 'Click to choose it'); c.el.addEventListener('click', () => { uid = c.item?.uid ?? null; draw(); }); return c; })();
  const lore = (m: MarkDef): 0 | 1 | 2 => loreOf(state.self?.mastery, m.id);
  /** Mine that it could go on, what I wear first. */
  const mine = (m: MarkDef): ItemInstance[] => { const gear = state.inv?.gear ?? emptyGear(); return [...GEAR_SLOTS.map((s) => gear[s]), ...(state.inv?.bag ?? [])].filter((i): i is ItemInstance => !!i && (canCarry(i, m) || (i.mark === m.id))); };
  const chosen = (): { m: MarkDef; all: ItemInstance[]; i: ItemInstance | undefined } => {
    const m = (pick ? MARKS[pick] : undefined) ?? MARK_LIST.find((x) => (state.inv?.goods[x.of] ?? 0) > 0) ?? MARK_LIST.find((x) => lore(x) > 0) ?? MARK_LIST[0]!, all = lore(m) > 0 ? mine(m) : [];
    return { m, all, i: all.find((x) => x.uid === uid) ?? all.find((x) => !x.mark) ?? all[0] };
  };
  const act = (): void => {
    const { m, i } = chosen(), npc = bench();
    if (!i || busy() || lore(m) === 0) return;
    const off = i.mark !== undefined, why = off ? null : markProblem(i, m, state.inv?.goods ?? {}, BEST_STUFF);
    if (why !== null || npc === null) { ui.g.bus.emit({ e: 'local:notice', text: why === null ? 'Step up to a bench or into a workshop' : MARK_FAILS[why], kind: 'error' }); return; }
    // The page stays with this one, also where nobody chose it: its rare thing is spent now, and the next that is ready would take its place.
    pick = shown = m.id; begin(); ui.tips.hide();
    intents.mark(npc, i.uid, off ? null : m.id);
  };
  go.addEventListener('click', act);
  const row = (into: Element, m: MarkDef, sel: boolean, on: number): void => {
    const known = lore(m), have = state.inv?.goods[m.of] ?? 0, b = h('button', `marks__row ${sel ? 'is-chosen' : ''} ${known ? '' : 'is-dark'}`, into, { type: 'button', tabindex: '-1' });
    keepFocusOut(b); b.style.setProperty('--mark', m.tint);
    div(`marks__pic ${known ? goodIcon(m.of) : ''}`, b, known ? '' : '?');
    const t = div('craft__rowText', b); div('marks__name', t, known ? m.name : 'Something');
    div('craft__rowSub', t, !known ? 'Nobody has told you' : on > 0 ? (m.part === 'lining' ? `You wear ${on} of ${LINED}` : 'You wear it') : have > 0 ? `${have > 1 ? `${have} times ` : ''}ready to be made` : 'You know where');
    if (on > 0) b.classList.add('is-worn'); else if (have > 0) b.classList.add('is-ready');
    b.addEventListener('click', () => { pick = m.id; uid = null; draw(); });
  };
  const line = (into: Element, icon: string, name: string, have: number, need: number): void => { const r = div(`craft__line ${have < need ? 'is-short' : ''}`, into); div(`craft__pic ${goodIcon(icon)}`, r); div('craft__lineName', r, name); div('craft__have', r, `${Math.min(have, 999)} / ${need}`); };
  function draw(): void {
    const c = state.classId ?? 'warrior', { m, all, i } = chosen(), known = lore(m), goods = state.inv?.goods ?? {}, worn = marksWorn(state.inv?.gear ?? emptyGear()), top = left.scrollTop;
    left.replaceChildren(...PARTS.flatMap((p) => { const box = div('marks__part'); div('craft__h', box, PART_NAMES[p]); for (const x of MARK_LIST) if (x.part === p) row(box, x, x === m, worn[x.id] ?? 0); return [box]; }));
    left.scrollTop = top;
    if (pick && shown !== pick) { shown = pick; left.querySelector('.is-chosen')?.scrollIntoView({ block: 'nearest' }); }
    // The mark itself.
    mid.replaceChildren(); mid.style.setProperty('--mark', m.tint);
    const r = RARE[m.of]!;
    if (known === 0) {
      h('h3', 'craft__name', mid, { text: 'Something for ' + { weapon: 'a weapon', chest: 'the chest', feet: 'the feet', lining: 'the lining' }[m.part] });
      div('craft__said', mid, 'There are people over there who know of it. Boards say things, and so does whoever has been out all night. Or one comes home with it and finds out.');
    } else {
      const s = sayMark(m, c);
      h('h3', 'craft__name', mid, { text: m.name }); div('craft__what', mid, m.part === 'lining' ? `${PART_NAMES[m.part]}. All ${LINED} of them:` : `${PART_NAMES[m.part]}. One mark to a piece`);
      div('marks__up', mid, s.up); div('marks__down', mid, s.down);
      if (m.part === 'lining') div('craft__said', mid, [1, 2].map((n) => { const x = sayMark(m, c, n); return `${n === 1 ? 'One piece' : 'Two'}: ${/\d+%/.exec(x.up)![0]} less harm, ${/\d+%/.exec(x.down)![0]} less from you`; }).join('. ') + '.');
      div('craft__h', mid, 'It takes');
      const bill = div('craft__bill', mid); line(bill, r.id, r.name, goods[r.id] ?? 0, 1);
      const use = bestBill(goods, BEST_STUFF), had = BEST_STUFF.reduce((n, id) => n + (goods[id] ?? 0), 0), first = Object.keys(use ?? {})[0] ?? BEST_STUFF.find((id) => goods[id]) ?? BEST_STUFF[0]!;
      line(bill, first, use ? Object.entries(use).map(([id, n]) => `${n} ${materialOf(id)!.name}`).join(', ') : 'Of the best stuff of any land, whatever kind', had, MARK_TAKES);
      // Holt says that the page says where the rest is to be found, and it said so of the rare thing only.
      if (!use) div('craft__said marks__where', mid, 'That lies near the main place of a land, and up in the ancient caches.');
      div('craft__h', mid, r.name);
      div('craft__said', mid, r.desc);
      div('marks__say', mid, `"${r.said}"`); div('craft__said marks__where', mid, `${whereRare(r, landOf())}.`);
    }
    // Onto what.
    all.forEach((x, k) => { const q = cell(k); q.set(x); q.el.hidden = false; q.el.classList.toggle('is-chosen', x === i); });
    for (let k = all.length; k < cells.length; k++) cells[k]!.el.hidden = true;
    things.hidden = all.length === 0;
    what.replaceChildren();
    if (i) {
      const has = i.mark ? MARKS[i.mark] : undefined;
      div('marks__thing', what, i.name);
      if (has) { const s = sayMark(has, c, 1); div('marks__on', what, `${has.name} is on it`).style.setProperty('--mark', has.tint); div('marks__up', what, s.up); div('marks__down', what, s.down); div('is-dim marks__loss', what, `Taken off, ${RARE[has.of]!.name} comes back to you. What it was fixed with does not.`); }
      else div('is-dim marks__loss', what, 'Nothing is on it yet. A mark goes where the thing goes: worn through, it leaves you only what it was made of.');
    } else div('is-dim marks__loss', what, known === 0 ? '' : isCrudeOnly(m) ? MARK_FAILS.crude : `Nothing of yours would carry it. It goes ${PART_NAMES[m.part].toLowerCase()}.`);
    const off = i?.mark !== undefined, why = !i ? 'place' : off ? null : markProblem(i, m, goods, BEST_STUFF), here = bench() !== null;
    go.textContent = off ? 'Take it off' : 'Put it on'; go.disabled = known === 0 || !i || why !== null || !here || busy();
    note.textContent = busy() ? 'Working' : known === 0 || !i ? '' : why !== null ? MARK_FAILS[why] : here ? 'It changes nothing else about the thing' : 'Step up to a bench or into a workshop';
  }
  const isCrudeOnly = (m: MarkDef): boolean => Object.values(state.inv?.gear ?? {}).some((i) => i && isCrude(i) && canCarry({ ...i, rarity: 'rare', ilvl: 15 }, m));
  /** Which land one stands in, by the country under one's feet: whoever tells one of a captain means the ones here. */
  const landOf = (): string | undefined => { const me = state.me; if (!me) return undefined; let best: string | undefined, d = Infinity; for (const n of FRONT_PLAN.nodes) { const q = Math.hypot(n.x - me.x, n.z - me.z); if (q < d) { d = q; best = n.id; } } return best?.split('.')[0]; };
  ui.on('marked', () => { uid = null; if (!ui.calm) animate(what, [{ filter: 'brightness(2)' }, { filter: 'none' }], 520); });
  return { el, draw, act, show(id) { pick = id; uid = null; } };
}
