import { BASE_LEVEL, GRADE_NAMES, isCrude, KITS, powerOf, MASTER_MS, WARN_AT, gradeOf, MARKS, holdsFor, isAwake, kitFor, knackOf, leftOf } from '@frontier/shared/frontline';
import { AT_HOME, emptyGear, itemWorth, RARITY, wearProblem, type ClassId, type GearSlot, type ItemInstance, type ItemStats } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass, itemIcon } from '../icons/index.ts';
import { gainFor, leadOf, leadTone, playOf, restOf } from '../logic/gain.ts';
import { roleOf, PLACE_NAMES, STAT_NAMES, STAT_ORDER, amounts, comparison, diffsOf, kindName, lineOf, otherPlace, setOf, signed, slotName, storyOf, verdictOf, type StatDiff, type Verdict } from '../logic/gear.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';
import type { Ui } from '../ui.ts';
import { tipCoins } from './goods.ts';

const myLevel = (ui: Ui): number => ui.g.state.me?.level ?? 1;
export const verdictFor = (ui: Ui, item: ItemInstance): Verdict => verdictOf(item, ui.g.state.inv, ui.g.state.classId, myLevel(ui));

/** "+4 Power, −2 Armor", or why not. In the second world "Power 120, was 100": that is what counts there. */
export function diffLine(ui: Ui, item: ItemInstance): string {
  const c = ui.g.state.classId, why = c ? wearProblem(item, c, myLevel(ui)) : null;
  return why === 'class' ? 'Not for your class' : why === 'level' ? `From level ${item.req}` : !AT_HOME && c ? leadOf(gainFor(item, ui.g.state.inv, c)) : lineOf(comparison(item, ui.g.state.inv, c).change);
}
/** The same with its colour, for a list. */
export function drawDiff(el: HTMLElement, ui: Ui, item: ItemInstance): void {
  const v = verdictFor(ui, item);
  el.className = `loot__diff is-${v === 'no' ? 'worse' : v}`;
  el.textContent = diffLine(ui, item) || 'Same as what you wear';
  const c = ui.g.state.classId, play = !AT_HOME && c && v !== 'no' ? playOf(gainFor(item, ui.g.state.inv, c), roleOf(c)) : '';
  if (play) div('loot__play', el, play);
}
/** The second world: what decides, in a line, and what one would notice of it. The small numbers come after it. */
function gainLines(into: HTMLElement, ui: Ui, item: ItemInstance, classId: ClassId): void {
  const g = gainFor(item, ui.g.state.inv, classId), play = playOf(g, roleOf(classId)), v = verdictFor(ui, item);
  // An axe for sword and shield is another way to fight, and not a worse one.
  const box = div(`tip__gain is-${v === 'worse' && g.from !== g.to ? 'even' : v}`, into);
  div(`tip__lead is-${v === 'worse' && leadTone(g) === 'up' ? 'even' : leadTone(g)}`, box, leadOf(g));
  if (play) div('tip__play', box, play);
  for (const x of restOf(g)) div('is-dim', box, x);
  // The small numbers, last, and what they are measured by.
  const small = (words: string, change: ItemStats): void => { const row = div('tip__stats tip__stats--small', box); for (const { k, d } of diffsOf(change)) div(d > 0 ? 'is-up' : 'is-down', row, `${signed(d)} ${STAT_NAMES[k]}`); if (words) div('is-dim', box, words); };
  const c = comparison(item, ui.g.state.inv, classId), other = otherPlace(item, ui.g.state.inv?.gear ?? emptyGear(), classId);
  small(c.off.length ? `instead of ${c.off.map((i) => i.name).join(' and ')}` : '', c.change);
  if (other && JSON.stringify(other.change) !== JSON.stringify(c.change)) small(`instead of ${other.off.name}, power ${powerOf(other.off.ilvl)}`, other.change);
}

/** What a weapon has in it for whoever knows its kind, and how far I have come with it. */
function knackLines(into: HTMLElement, item: ItemInstance, classId: ClassId, mastery: Readonly<Record<string, number>> | undefined): void {
  // One hand or the other decides: the shield for a warrior, the orb for a mage. Whatever else is held has nothing of its own.
  const as = { mainhand: item.slot === 'offhand' ? null : item, offhand: item.slot === 'offhand' ? item : null }, kit = kitFor(classId, as), k = knackOf(kit);
  if (!k || !KITS[kit].weapons.includes(item.base)) return;
  const awake = isAwake(mastery, kit), min = Math.floor((mastery?.[kit] ?? 0) / 60_000);
  tipText(into, `${k.name}: ${k.text}`, awake ? 'is-gold' : 'is-dim');
  if (!awake) tipText(into, `Wakes once you have fought with ${KITS[kit].name} for ${MASTER_MS / 3_600_000} hours, and stays with you. So far ${min >= 60 ? `${Math.floor(min / 60)} h ` : ''}${min % 60} min.`, 'is-dim');
}
/** What is marked on it: what one gets, and what it costs. A lining says what all the pieces I wear do together. */
function markLines(into: HTMLElement, item: ItemInstance, classId: ClassId): void {
  const m = item.mark ? MARKS[item.mark] : undefined;
  if (!m) return;
  const box = div('tip__mark', into); box.style.setProperty('--mark', m.tint);
  div('tip__markname', box, m.name); div('is-up', box, m.gives(classId, 1)); div('is-down', box, m.costs(classId, 1));
  if (m.part === 'lining') div('is-dim', box, `Of three pieces: ${m.gives(classId, 3).toLowerCase()}, and ${m.costs(classId, 3).replace(/^You/, 'you')}`);
}
/** Item tooltip: what it is, what it gives, and what would change if you put it on. `price`: what somebody asks for it; otherwise it says what they would pay. */
export function itemTip(into: HTMLElement, ui: Ui, item: ItemInstance, worn: boolean, hint: string, price?: number): void {
  const { inv, classId } = ui.g.state, level = myLevel(ui), why = classId ? wearProblem(item, classId, level) : null;
  into.dataset.rarity = item.rarity;
  tipTitle(into, item.name, RARITY[item.rarity].color);
  const what = div('tip__pair', into);
  h('span', '', what, { text: slotName(item.slot) });
  h('span', why === 'class' ? 'is-warn' : '', what, { text: kindName(item) });
  div('tip__ilvl', into, AT_HOME ? `${RARITY[item.rarity].name}, item level ${item.ilvl}` : `${item.ilvl <= BASE_LEVEL && !isCrude(item) ? 'Simple' : GRADE_NAMES[gradeOf(item.ilvl)]}, power ${powerOf(item.ilvl)}`);
  const compared = !AT_HOME && !worn && classId !== null && why !== 'class';
  if (compared) gainLines(into, ui, item, classId);

  const list = div(`tip__stats ${AT_HOME ? '' : 'tip__stats--small'}`, into);
  for (const k of STAT_ORDER) {
    const v = item.stats[k];
    if (!v) continue;
    const row = div(k === 'armor' ? 'is-plain' : '', list, `${k === 'armor' ? Math.round(v) : signed(v)} ${STAT_NAMES[k]}`), pct = amounts(k, v, level);
    if (pct) h('span', 'tip__pct', row, { text: ` ${pct}` });
  }
  if (list.childElementCount === 0) div('is-dim', list, 'Keeps the wind out. That is all it does.');

  const set = setOf(item, inv?.gear ?? null);
  if (set) {
    const box = div('tip__set', into);
    div('tip__sethead', box, `${set.name} (${set.worn}/${set.pieces.length})`);
    for (const p of set.pieces) div(p.worn ? 'is-worn' : 'is-dim', box, p.name);
    for (const b of set.bonuses) div(b.on ? 'is-up' : 'is-dim', box, `With ${b.pieces}: ${b.text}`);
  }
  if (!AT_HOME && classId) { markLines(into, item, classId); knackLines(into, item, classId, ui.g.state.self?.mastery); }
  if (item.made) tipText(into, `Made by ${item.made.by}`, 'tip__maker');
  if (!AT_HOME) tipText(into, holdsFor(item), leftOf(item) <= WARN_AT[0] ? 'is-warn' : 'is-dim');
  if (item.bound) tipText(into, 'Yours alone', 'is-dim'); else if (item.bind === 'equip') tipText(into, 'Becomes yours alone when you wear it', 'is-dim');
  if (item.req > 1) tipText(into, `Needs level ${item.req}`, why === 'level' ? 'is-warn' : 'is-dim');
  if (why === 'class') tipText(into, 'Your class cannot use this', 'is-warn');
  const story = storyOf(item);
  if (story) tipText(into, story, 'tip__story');

  if (AT_HOME && !worn && why !== 'class') {
    const c = comparison(item, inv, classId), other = otherPlace(item, inv?.gear ?? emptyGear(), classId);
    changes(into, c.off.length ? `Instead of ${c.off.map((i) => i.name).join(' and ')}` : 'You have nothing there yet', diffsOf(c.change));
    if (other) changes(into, `Instead of ${other.off.name}`, diffsOf(other.change));
  }
  tipCoins(into, price === undefined ? 'Sells for' : 'Costs', price ?? itemWorth(item));
  if (hint && why !== 'class') tipText(into, hint, 'is-dim');
}
function changes(into: HTMLElement, words: string, diffs: readonly StatDiff[]): void {
  tipText(into, words, 'tip__vs');
  if (diffs.length === 0) { tipText(into, 'No change', 'is-dim'); return; }
  const cmp = div('tip__stats tip__stats--row', into);
  for (const { k, d } of diffs) h('div', d > 0 ? 'is-up' : 'is-down', cmp, { text: `${signed(d)} ${STAT_NAMES[k]}` });
}

export interface ItemCell { el: HTMLButtonElement; set(item: ItemInstance | null): void; readonly item: ItemInstance | null; /** A place on the body, or null for a square of a bag. */ readonly place: GearSlot | null }

/** One square holding at most one item. */
export function createItemCell(ui: Ui, parent: Element, place: GearSlot | null, side: 'left' | 'right', hint: (i: ItemInstance) => string, price?: (i: ItemInstance) => number): ItemCell {
  const el = h('button', 'cell', parent, { type: 'button', tabindex: '-1' });
  keepFocusOut(el);
  if (place) { div(`cell__ghost ${iconClass('sl', place)}`, el); el.dataset.place = place; }
  const art = div('cell__art ic', el);
  const mark = div('cell__mark ic', el);
  mark.hidden = true;
  // The second world: how much is left of it, once that is worth knowing.
  const sign = AT_HOME ? null : div('cell__sign', el);
  if (sign) sign.hidden = true;
  const wear = AT_HOME ? null : div('cell__wear', el), left = wear && div('', wear);
  if (wear) wear.hidden = true;
  let item: ItemInstance | null = null;
  ui.tips.attach(el, (into) => {
    delete into.dataset.rarity;
    if (item) itemTip(into, ui, item, place !== null, hint(item), price?.(item));
    else if (place) { tipTitle(into, PLACE_NAMES[place]); tipText(into, ui.g.state.inv?.gear.mainhand?.slot === 'twohand' && place === 'offhand' ? 'Your weapon needs both hands' : 'Nothing there yet', 'is-dim'); } else return false;
    return true;
  }, side);
  const label = place ? `${PLACE_NAMES[place]}: empty` : 'Empty';
  el.setAttribute('aria-label', label);
  return {
    el, place,
    get item() { return item; },
    set(next) {
      item = next;
      if (next) el.dataset.uid = next.uid; else delete el.dataset.uid;
      el.classList.toggle('has-item', !!next);
      art.className = next ? `cell__art ${itemIcon(next)}` : 'cell__art ic';
      if (next) { el.dataset.rarity = next.rarity; el.setAttribute('aria-label', next.name); } else { delete el.dataset.rarity; el.setAttribute('aria-label', label); }
      const m = next?.mark ? MARKS[next.mark] : undefined;
      if (sign) { sign.hidden = !m; if (m) sign.style.setProperty('--mark', m.tint); }
      const k = next && wear ? leftOf(next) : 1;
      if (wear && left) { wear.hidden = k > 0.5; wear.classList.toggle('is-low', k <= WARN_AT[0]); left.style.width = `${Math.max(4, Math.round(k * 100))}%`; }
      const v = next && !place ? verdictFor(ui, next) : 'even';
      el.classList.toggle('is-foreign', v === 'no');
      mark.hidden = v !== 'better';
      if (v === 'better') mark.className = `cell__mark ${iconClass('gl', 'up')}`;
    },
  };
}
