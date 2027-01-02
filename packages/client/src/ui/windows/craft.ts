import { FRONT_PLAN, GRADE_NAMES, TOP_STRENGTH, frontNow, gradeOf, nodeOf, powerOf, sharesOf } from '@frontier/shared/frontline';
import { AT_HOME, GOODS, INVENTORY_SIZE, type Profile } from '@frontier/shared';
import { OPEN_TRADES, MOST_TRADES, TEACHES, TRADES, firstTeaches, WORK_REACH, cutsFor, handFor, handIn, handOf, workedOf, KNOWS_STUFF, lineName, madeItem, madeKey, materialOf, patternOf, type MaterialDef, type PatternDef, type TradeId } from '@frontier/shared/crafts';
import { animate, div, h, keepFocusOut, textOf } from '../dom.ts';
import { goodIcon, iconClass, itemIcon } from '../icons/index.ts';
import { PURPOSE, WHERE, cutName, cutPoints, forMe, likelyCut, likelyStuff, ordersFor, patternsOf, planOf, rankCuts, stuffSeen, recipesOf, storesOf, stuffFor, stuffNear, type Order } from '../logic/crafts.ts';
import { gainFor } from '../logic/gain.ts';
import { wantsMade } from '../logic/tales.ts';
import { coinRow } from '../parts/coins.ts';
import { pinnedRecipe, type Pinned } from '../parts/pinned.ts';
import { tipFacts, tipText, tipTitle } from '../parts/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import type { Dialog } from './dialog.ts';
import { tipCoins } from './goods.ts';
import { createItemCell, itemTip, verdictFor, type ItemCell } from './items.ts';
import { createMarksPage } from './marks.ts';
import { createWorkbench } from '../frontline/workbench.ts';

/**
 * The window of a trade: on the left what can be made, in the middle of what and to what purpose, on the right the thing itself, as
 * it will be, against what one wears. Opened at an anvil or a bench; with K anywhere, to think it over. The second page is the stores.
 */
export interface CraftWindow extends Part, Dialog { toggle(): void; /** The stores, from the bag. */ stores(): void }
type Page = TradeId | 'stores' | 'marks' | /** What is best for me, and what of it I can make now: what the second world's bench opens on (frontline/workbench.ts). */ 'make';
const isTrade = (p: Page): p is TradeId => p !== 'stores' && p !== 'marks' && p !== 'make';
/** The second world asks for no hand: whoever has the stuff may work it. */
const ANY_STUFF = 99;
const FEW_CUTS = 3, MADE_MS = 9000;

export function createCraftWindow(ui: Ui, shop: { readonly open: boolean }): CraftWindow {
  const { state, intents } = ui.g;
  let page: Page = 'stores', dirty = true, at: number | null = null, forOrder: string | null = null, sent = 0;
  const chosen: Partial<Record<TradeId, { pattern?: string; of?: string; cut?: string }>> = {};
  const win = ui.windows.create({ id: 'craft', title: 'Trades', onOpen: () => { dirty = true; }, onClose: () => { at = null; forOrder = null; } });
  const tabs = div('shelves craft__tabs', win.body), order = div('craft__order', win.body), learn = div('craft__learn', win.body), work = div('craft', win.body), store = div('craft__store', win.body);

  // ── Left: what there is to make ──
  const left = div('craft__left', work), handLine = textOf(div('craft__hand', left)), bar = div('craft__bar', left), fill = div('craft__fill', bar), list = div('craft__list', left), doneLine = textOf(div('craft__done', left)), foundEl = div('craft__found', left), foundLine = textOf(foundEl), lay = h('button', 'craft__lay', left, { type: 'button', tabindex: '-1', text: 'Lay this trade down' });
  // ── Middle: of what, and what for ──
  const mid = div('craft__mid', work), name = textOf(h('h3', 'craft__name', mid)), what = textOf(div('craft__what', mid));
  div('craft__h', mid, 'Material'); const stuff = div('craft__stuff', mid), said = textOf(div('craft__said', mid));
  div('craft__h', mid, 'Requires'); const bill = div('craft__bill', mid);
  div('craft__h', mid, 'Best for'); const aims = div('craft__aims', mid), cutBox = div('craft__cutBox', mid), cutList = div('craft__cutList', cutBox), cuts = div('craft__cuts', cutList), more = h('button', 'craft__lay craft__more', cutList, { type: 'button', tabindex: '-1' });
  /** Is there more of them further down? Then the edge says so. */
  const edge = (): void => { cutBox.classList.toggle('is-more', cutList.scrollHeight - cutList.scrollTop - cutList.clientHeight > 6); };
  cutList.addEventListener('scroll', edge, { passive: true });
  // ── Right: the thing itself ──
  const right = div('craft__right', work), shown = div('craft__thing', right), foot = div('craft__foot', right), make = h('button', 'btn btn--big craft__make', foot, { type: 'button', tabindex: '-1' }), makeText = textOf(h('span', '', make)), noteEl = div('craft__note', foot), note = textOf(noteEl), wear = h('button', 'btn btn--plain craft__wear', foot, { type: 'button', tabindex: '-1', text: 'Equip' }), track = h('button', 'btn btn--plain craft__track', foot, { type: 'button', tabindex: '-1' }), trackText = textOf(track);
  const chosenNow = (): Pinned | null => { if (!isTrade(page)) return null; const { p, m, cut } = pickOf(page); return { pattern: p.id, of: m.id, cut: cut.id }; };
  keepFocusOut(track); track.addEventListener('click', () => { const c = chosenNow(); if (c) pinnedRecipe.set(pinnedRecipe.is(c) ? null : c); dirty = true; });
  /** What has just been made: it lies in the bag, and the next question is whether one wears it. */
  let last: { uid: string; /** Whom it goes to, if it is not for me. */ to: string | null; until: number } | null = null;
  /** The click is answered at once: he steps up to it first, and only then does the bar run. */
  let begun = -1e9, waits: string | null = null;
  const STEP_UP_MS = 1300, atWork = (): boolean => state.cast !== null || performance.now() - begun < STEP_UP_MS;
  wear.addEventListener('click', () => { if (last) intents.equip(last.uid); last = null; dirty = true; });
  for (const b of [make, lay, more, wear]) keepFocusOut(b);
  let all_ = false; more.addEventListener('click', () => { all_ = true; dirty = true; });

  const near = (t: TradeId): number | null => { const me = state.me; if (!me) return null; for (const e of state.entities.values()) if ((AT_HOME ? e.meta.station === t : e.meta.station !== undefined) && Math.hypot(e.x - me.x, e.z - me.z) <= WORK_REACH + 0.3) return e.id; return null; };
  const cells: ItemCell[] = [];
  const cell = (i: number): ItemCell => cells[i] ??= ((): ItemCell => { const c = createItemCell(ui, list, null, 'right', () => 'Click to select'); c.el.addEventListener('click', () => { if (isTrade(page) && c.el.dataset.pattern) { if (!AT_HOME) ui.tips.hide(); /* It stands large on the right now, and its card would lie over what it takes. */ chosen[page] = { ...chosen[page], pattern: c.el.dataset.pattern }; delete chosen[page]!.cut; dirty = true; } }); return c; })();

  /** Nobody has pointed at anything yet: the first thing I could make here and now that beats what I wear, else that would. */
  const worthIt = (t: TradeId, all: readonly PatternDef[], hand: number): PatternDef => {
    const cls = state.classId ?? 'warrior', goods = state.inv?.goods ?? {}, better = all.filter((x) => { const m = likelyStuff(x, hand, goods), hand_ = AT_HOME ? hand : handFor(state.crafts, t, m); return forMe(x, cls) && verdictFor(ui, madeItem(x, m, likelyCut(x, m, Math.max(1, hand_), state.inv ?? null, cls).id, Math.max(1, hand_, m.needs), '')) === 'better'; });
    const p = better.find((x) => planOf(x, likelyStuff(x, hand, goods), cutsFor(x)[0]!, { crafts: state.crafts, inv: state.inv ?? null, name: '', near: true, room: 1 }, false).why === null) ?? better[0] ?? all[0]!;
    chosen[t] = { ...chosen[t], pattern: p.id };
    return p;
  };
  /** The second world has one bench for every trade, and it opens at whatever can be made here and now and does me the most good. With nothing to hand, at a weapon that takes only what lies nearest: that is where everybody begins. */
  const openAt = (t: TradeId): TradeId => {
    const cls = state.classId, inv = state.inv; if (AT_HOME || !cls || !inv) return t;
    // Somebody has told him to make something, and the arrow has brought him here for one thing: that one.
    const want = wantsMade(state.tales.log, cls, inv); if (want) { chosen[want.trade] = { pattern: want.id }; return want.trade; }
    let best: { t: TradeId; p: string; by: number } | null = null, arm: { t: TradeId; p: string; short: number } | null = null;
    for (const o of OPEN_TRADES) for (const x of patternsOf(o, cls, inv.goods)) {
      if (!forMe(x, cls)) continue;
      const m = likelyStuff(x, ANY_STUFF, inv.goods), hand = Math.max(m.needs, handFor(state.crafts, o, m)), cut = likelyCut(x, m, hand, inv, cls), item = madeItem(x, m, cut.id, hand, ''), g = gainFor(item, inv, cls), by = g.then - g.mine;
      if (by <= 0) continue;
      const bill = planOf(x, m, cut, { crafts: state.crafts, inv, name: '', near: true, room: 1 }, false).bill, short = bill.reduce((n, l) => n + Math.max(0, l.need - l.have), 0) + (bill.some((l) => l.family === 'hide' || l.family === 'fibre') ? 20 : 0);
      if (short === 0 && by > (best?.by ?? 0)) best = { t: o, p: x.id, by };
      if ((item.slot === 'mainhand' || item.slot === 'twohand') && short < (arm?.short ?? Infinity)) arm = { t: o, p: x.id, short };
    }
    const to = best ?? (Object.values(chosen).some((x) => x?.pattern) ? null : arm); if (!to) return t;
    chosen[to.t] = { pattern: to.p }; return to.t;
  };
  const pickOf = (t: TradeId): { p: PatternDef; m: MaterialDef; cut: Profile; order: Order | undefined } => {
    const cls = state.classId ?? 'warrior', hand = AT_HOME ? handIn(state.crafts, t) : ANY_STUFF, all = patternsOf(t, cls, state.inv?.goods), had = chosen[t] ?? {}, wanted = ordersFor(state.tales, t).find((o) => o.tale === forOrder), p = (wanted && !wanted.goal.patterns.includes(had.pattern ?? '') ? patternOf(wanted.goal.patterns[0]!) : had.pattern ? patternOf(had.pattern) : undefined) ?? worthIt(t, all, hand);
    const goods = state.inv?.goods ?? {}, m = (had.of ? stuffFor(p).find((x) => x.id === had.of) : undefined) ?? likelyStuff(p, hand, goods), usable = cutsFor(p, forMe(p, cls) ? cls : null);
    return { p, m, cut: usable.find((x) => x.id === had.cut) ?? likelyCut(p, m, Math.max(1, AT_HOME ? hand : handFor(state.crafts, t, m)), state.inv ?? null, cls), order: wanted };
  };
  const doIt = (): void => {
    if (!isTrade(page) || performance.now() - sent < 400) return;
    const t = page, { p, m, cut, order: o } = pickOf(t), here = near(t), plan = planFor(t);
    if (plan.why || here === null) { ui.g.bus.emit({ e: 'local:notice', text: plan.words || `Step up to ${TRADES[t].place}`, kind: 'error' }); return; }
    sent = begun = performance.now(); waits = o ? o.goal.who.split(',')[0]! : null; last = null; dirty = true; ui.tips.hide();
    intents.craft({ npc: here, trade: t, pattern: p.id, of: m.id, cut: cut.id, ...(o ? { tale: o.tale } : {}) });
  };
  make.addEventListener('click', doIt);
  const planFor = (t: TradeId) => { const { p, m, cut, order: o } = pickOf(t); return planOf(p, m, cut, { crafts: state.crafts, inv: state.inv ?? null, name: state.me?.name ?? '', near: near(t) !== null, room: INVENTORY_SIZE - (state.inv?.bag.length ?? 0) }, !!o); };
  lay.addEventListener('click', () => { if (!isTrade(page)) return; if (lay.dataset.sure !== 'yes') { lay.dataset.sure = 'yes'; lay.textContent = 'Nothing you know is lost. Lay it down?'; return; } intents.leaveTrade(page); });

  // ── Pages ──
  /** The second world: what is marked on gear. One bench does for that as for every trade. */
  const marks = AT_HOME ? null : createMarksPage(ui, win.body, () => near('smith'), atWork, () => { sent = begun = performance.now(); dirty = true; });
  const quick = AT_HOME ? null : createWorkbench(ui, win.body, () => near('smith'), atWork, () => { sent = begun = performance.now(); dirty = true; }, () => { ui.windows.toggle('craft', false); });
  /** The second world: four pages, the one that does for the first evenings in front; the trades with every stuff and every cut behind one of them. */
  let trade: TradeId = OPEN_TRADES[0]!;
  const drawTabsThere = (): void => {
    const row = (all: readonly (readonly [string, boolean, () => void])[], small: boolean): HTMLElement => { const el = div(`craft__tabRow ${small ? 'is-small' : ''}`); for (const [text, on, go] of all) { const b = h('button', `pick ${on ? 'is-on' : ''}`, el, { type: 'button', tabindex: '-1', text }); keepFocusOut(b); b.addEventListener('click', () => { go(); dirty = true; }); } return el; }, to = (p: Page) => (): void => { page = p; };
    if (isTrade(page)) trade = page;
    const own = isTrade(page);
    tabs.replaceChildren(row([['Craft', page === 'make', to('make')], ['All recipes', own, () => { page = openAt(trade); }], ['Marks', page === 'marks', to('marks')], ['Materials', page === 'stores', to('stores')]], false), ...(own ? [row(OPEN_TRADES.map((t) => [TRADES[t].name, t === page, to(t)] as const), true)] : []));
  };
  const drawTabs = (): void => {
    if (!AT_HOME) { drawTabsThere(); return; }
    const mine = state.crafts.now, all: Page[] = [...new Set<Page>([...mine, ...(isTrade(page) ? [page] : []), ...(AT_HOME ? [] : ['marks' as const]), 'stores'])];
    tabs.replaceChildren(...all.map((x) => { const b = h('button', `pick ${x === page ? 'is-on' : ''}`, null, { type: 'button', tabindex: '-1', text: x === 'stores' ? 'Stores' : x === 'marks' || x === 'make' ? 'Marks' : `${TRADES[x].name}${mine.includes(x) && AT_HOME ? `, ${handIn(state.crafts, x)}` : ''}` }); keepFocusOut(b); b.addEventListener('click', () => { page = x; dirty = true; }); return b; }));
  };
  const drawOrder = (t: TradeId): void => {
    const open = ordersFor(state.tales, t), o = open[0];
    order.hidden = !o || !state.crafts.now.includes(t);
    if (!o || order.hidden) return;
    const on = forOrder === o.tale, b = h('button', `btn ${on ? 'btn--plain' : ''} btn--small`, null, { type: 'button', tabindex: '-1', text: on ? 'For myself instead' : 'Make it for them' });
    keepFocusOut(b); b.addEventListener('click', () => { forOrder = on ? null : o.tale; dirty = true; });
    const text = div('craft__orderText'); div('craft__orderFor', text, on ? `This item is for ${o.goal.who}` : `Requested by ${o.goal.who}`); div('is-dim', text, on ? `${o.name}. This item is for them, and crafting it is free` : `${o.goal.patterns.map((k) => what_(k)).join(' or ')}, from any material`);
    order.classList.toggle('is-on', on);
    order.replaceChildren(div(`craft__orderMark ${iconClass('mk', 'ready')}`), text, b);
  };
  const what_ = (k: string): string => { const q = patternOf(k); return q ? madeItem(q, stuffFor(q)[0]!, cutsFor(q)[0]!.id, 1, '').name.replace(/ of .*/, '').replace(new RegExp(`^${stuffFor(q)[0]!.word} `), '') : ''; };
  const drawLearn = (t: TradeId): void => {
    const d = TRADES[t], had = state.crafts.trades[t], full = state.crafts.now.length >= MOST_TRADES, open = OPEN_TRADES.includes(t), b = h('button', 'btn btn--big', null, { type: 'button', tabindex: '-1', text: had === undefined ? `Take up ${d.name.toLowerCase()}` : `Take up ${d.name.toLowerCase()} again` });
    keepFocusOut(b); b.disabled = at === null || full || !open;
    b.addEventListener('click', () => { if (at !== null) { sent = performance.now(); intents.takeTrade(at, t); } });
    const words = div('craft__blurb', null, d.blurb), rules = div('craft__rules', null);
    div('', rules, 'What one makes for the first time teaches most, and what somebody has asked for. The hundredth dagger teaches nothing.');
    div('', rules, 'Two trades at a time. Whoever changes keeps what he has learned.');
    if (d.where) div('craft__was', rules, `There is ${d.place} in ${d.where}, and in many a town beyond. In Briarvale there is none.`);
    if (had !== undefined) div('craft__was', rules, `You were at ${handOf(had).hand}, and still are.`);
    if (full) div('craft__was', rules, `You practise ${state.crafts.now.map((x) => TRADES[x].name.toLowerCase()).join(' and ')}. Lay one of them down first, on its page.`);
    const sample = div('craft__sample'); for (const p of patternsOf(t, state.classId ?? 'warrior').slice(0, 6)) div(`craft__pic ${itemIcon(madeItem(p, stuffFor(p)[0]!, cutsFor(p)[0]!.id, 1, ''))}`, sample);
    learn.replaceChildren(words, sample, rules, b);
  };
  const drawWork = (t: TradeId): void => {
    const cls = state.classId ?? 'warrior', { p, m, cut, order: o } = pickOf(t), hand = AT_HOME ? handOf(state.crafts.trades[t] ?? 0) : { hand: ANY_STUFF, into: 0, of: 0 }, on = (x: MaterialDef): number => (AT_HOME ? hand.hand : handFor(state.crafts, t, x)), plan = planFor(t), goods = state.inv?.goods ?? {}, all = o ? patternsOf(t, cls, goods).filter((x) => o.goal.patterns.includes(x.id)) : patternsOf(t, cls, goods);
    handLine(AT_HOME ? `${TRADES[t].name}, hand ${hand.hand}` : TRADES[t].name); fill.style.width = `${hand.of ? Math.round((hand.into / hand.of) * 100) : 100}%`;
    bar.title = hand.of ? `${hand.into} of ${hand.of} to the next` : 'There is nobody better';
    all.forEach((x, i) => { const c = cell(i), mm = x === p ? m : likelyStuff(x, hand.hand, goods), k = x === p ? cut : likelyCut(x, mm, on(mm), state.inv ?? null, cls); c.set(madeItem(x, mm, k.id, Math.max(on(mm), mm.needs), state.me?.name ?? '')); c.el.hidden = false; c.el.dataset.pattern = x.id; c.el.classList.toggle('is-chosen', x === p); c.el.classList.toggle('is-new', !state.crafts.made.includes(madeKey(x, mm))); });
    for (let i = all.length; i < cells.length; i++) cells[i]!.el.hidden = true;
    const known = patternsOf(t, cls, goods), once = known.filter((x) => state.crafts.made.includes(`${x.id}/${m.id}`)).length;
    doneLine(`${m.name}: ${once} of ${known.length} made`);
    const found = recipesOf(t, goods); foundLine(`Recipes found: ${found.have} of ${found.of}`); foundEl.title = found.words;
    lay.dataset.sure = ''; lay.textContent = 'Lay this trade down';
    // Over there everybody has every trade, and how well he does a thing goes by what he has made of that stuff.
    if (!AT_HOME) { lay.hidden = true; bar.hidden = true; doneLine(''); foundLine(''); }
    name(plan.item.name); what(!AT_HOME ? `${GRADE_NAMES[gradeOf(plan.item.ilvl)]}, power ${powerOf(plan.item.ilvl)}` : plan.first ? `New to you: teaches ${firstTeaches(m.needs) + (o ? TEACHES.order : 0)}` : o ? `Teaches ${TEACHES.order + TEACHES.again}, because somebody asked` : 'You have made this before. It teaches next to nothing');
    // Of what.
    stuff.replaceChildren(...(AT_HOME ? stuffNear(p, hand.hand, goods, m) : stuffSeen(p, goods, state.crafts, m)).map((x) => {
      const n = goods[x.id] ?? 0, shut = x.needs > hand.hand, b = h('button', `cell cell--good craft__m ${x === m ? 'is-chosen' : ''} ${shut ? 'is-shut' : ''}`, null, { type: 'button', tabindex: '-1', 'aria-label': x.name });
      keepFocusOut(b); div(`cell__art ${goodIcon(x.id)}`, b); div('cell__n', b, shut ? `hand ${x.needs}` : String(n));
      b.addEventListener('click', () => { chosen[t] = { ...chosen[t], pattern: p.id, of: x.id }; dirty = true; });
      ui.tips.attach(b, (into) => { materialTip(into, x, n); return true; }, 'top');
      return b;
    }));
    said(`${m.name}. ${m.good}${plan.next !== null ? (AT_HOME ? ` One item level more from hand ${plan.next}.` : ` You have made ${workedOf(state.crafts, m) || 'no'} different items from it. After ${KNOWS_STUFF}, everything you make from it has 10 more power.`) : ''}`);
    // What for: by what one wants to do with it.
    const usable = cutsFor(p, forMe(p, cls) ? cls : null), roles = [...new Set(usable.map((x) => x.role))], take = (id: string): void => { chosen[t] = { ...chosen[t], pattern: p.id, of: m.id, cut: id }; dirty = true; };
    aims.hidden = roles.length < 2;
    aims.replaceChildren(...roles.map((r) => { const b = h('button', `pick ${r === cut.role ? 'is-on' : ''}`, null, { type: 'button', tabindex: '-1', text: PURPOSE[r] }); keepFocusOut(b); b.addEventListener('click', () => { if (r !== cut.role) take(likelyCut(p, m, Math.max(1, on(m)), state.inv ?? null, cls, r).id); }); return b; }));
    // The best few of them first. Whoever wants to weigh all of them against each other asks for the rest.
    const some = usable.filter((x) => x.role === cut.role), rank = new Map(rankCuts(p, m, some, Math.max(1, on(m)), state.inv ?? null, cls).map((x, i) => [x.id, i])), few = all_ ? some : some.filter((x) => rank.get(x.id)! < FEW_CUTS || x === cut);
    more.hidden = all_ || few.length === some.length; more.textContent = `${some.length - few.length} more options`;
    cuts.replaceChildren(...few.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!).map((x) => { const b = h('button', `craft__cut ${x.id === cut.id ? 'is-chosen' : ''}`, null, { type: 'button', tabindex: '-1' }); keepFocusOut(b); const n = div('craft__cutName', b, cutName(x.id).replace(/^of (the )?/, '')); if (rank.get(x.id) === 0 && forMe(p, cls)) div('craft__best', n, 'recommended'); div('craft__cutSub', b, cutPoints(p, m, x, on(m))); b.addEventListener('click', () => take(x.id)); return b; }));
    bill.replaceChildren(...plan.bill.map((l, i) => { const id = l.of[0]?.[0] ?? '', r = div(`craft__line ${l.have < l.need ? 'is-short' : ''}`); div(`craft__pic ${goodIcon(id || l.rare?.id || (i === 0 ? m.id : idOf(lineName(l, m, i))))}`, r); const what_ = div('craft__lineName', r, l.of.length > 1 ? l.of.map(([x, n]) => `${n} ${materialOf(x)!.name}`).join(', ') : materialOf(id)?.name ?? lineName(l, m, i)); if (!AT_HOME && l.have < l.need) { const w = WHERE[l.rare?.id ?? (i === 0 ? m.id : idOf(lineName(l, m, i)))]; if (w) div('craft__where', what_, w); } div('craft__have', r, `${Math.min(l.of.length === 1 && l.have >= l.need ? goods[id] ?? 0 : l.have, 999)} / ${l.need}`); return r; }));
    if (plan.fee > 0) { const r = div(`craft__line ${plan.why === 'coins' ? 'is-short' : ''}`, bill); div('craft__pic ic', r); div('craft__lineName', r, 'Coal, thread, and the place'); coinRow(r, plan.fee); }
    // The thing.
    shown.replaceChildren(); const pic = div('craft__big', shown); div(`craft__art ${itemIcon(plan.item)}`, pic); itemTip(shown, ui, plan.item, false, '');
    const v = verdictFor(ui, plan.item); pic.classList.toggle('is-better', v === 'better');
    const busy_ = atWork(), run = state.cast; make.disabled = plan.why !== null || busy_; makeText(o ? 'Craft for them' : 'Craft');
    const made = last && performance.now() < last.until ? last : null, mine = made ? state.inv?.bag.find((i) => i.uid === made.uid) : undefined;
    wear.hidden = !mine || verdictFor(ui, mine) === 'no';
    note(busy_ ? `${TRADES[t].doing}${waits ? `, for ${waits}` : ''}` : made?.to ? `Crafted. The item goes to ${made.to}` : mine ? 'Crafted. The item is in your bag' : plan.words || 'These are the exact stats of the item');
    trackText(pinnedRecipe.is({ pattern: p.id, of: m.id, cut: cut.id }) ? 'Stop tracking' : 'Track materials');
    noteEl.classList.toggle('is-made', !busy_ && made !== null); noteEl.classList.toggle('is-busy', busy_ && run !== null);
    if (run) noteEl.style.setProperty('--work', `${Math.round(run.end - run.start)}ms`);
    edge();
  };
  const idOf = (n: string): string => storeIds.find((x) => materialOf(x)!.name === n) ?? '';
  // Only what this world has: WHERE names the stuff of both.
  const storeIds = Object.keys(WHERE).filter((id) => materialOf(id) !== undefined);
  function materialTip(into: HTMLElement, m: MaterialDef, n: number): void { delete into.dataset.rarity; tipTitle(into, m.name); tipFacts(into, [AT_HOME ? `Item level ${m.ilvl} to ${m.ilvl + 2}` : `Power ${powerOf(m.ilvl)}${m.ilvl < TOP_STRENGTH ? ` to ${powerOf(m.ilvl + 1)}` : ''}`, ...(AT_HOME ? [`from hand ${m.needs}`] : []), ...(n ? [`You have ${n}`] : [])]); tipText(into, m.desc); tipText(into, m.good); tipText(into, WHERE[m.id] ?? '', 'is-dim'); }
  /** The second world: what every place of ours has put by for me, and whether I can take it here and now. */
  const drawShares = (): void => {
    const v = frontNow(), all = sharesOf((n) => { const s = v.nodes[n]; return s?.phase === 'front' || s?.phase === 'pacified'; }, state.self?.mastery, Date.now()), now = Date.now(), mine = all.filter((s) => s.earned), idle = all.length - mine.length, due = mine.filter((s) => s.at <= now), here = near('smith');
    const box = div(`craft__order ${due.length > 0 ? 'is-on' : ''} craft__share`, store), text = div('craft__orderText', box), sum = new Map<string, number>();
    for (const s of due) sum.set(s.id, (sum.get(s.id) ?? 0) + s.n);
    div('craft__orderFor', text, all.length === 0 ? 'None of our settlements has any shares to give yet' : mine.length === 0 ? 'There is no share for you yet' : due.length === 0 ? 'You have already taken your share today' : `Your share of ${due.length === 1 ? nodeOf(FRONT_PLAN, due[0]!.node).name : `${due.length} places`}`);
    div('is-dim', text, all.length === 0 ? 'Every settlement gives materials once a day to players who have helped it' : mine.length === 0 ? 'Our settlements give materials to players who have helped them this week, for example by destroying a camp, escorting a wagon, building or completing a quest' : due.length === 0 ? `${nodeOf(FRONT_PLAN, mine.reduce((a, b) => (b.at < a.at ? b : a)).node).name} has the next share for you in ${Math.max(1, Math.ceil((Math.min(...mine.map((s) => s.at)) - now) / 3_600_000))} hours` : [...sum].map(([id, n]) => `${n} ${materialOf(id)?.name ?? ''}`).join(', ') + '. Can\'t be traded');
    if (idle > 0 && mine.length > 0) div('is-dim', text, idle === 1 ? 'One more settlement would give you a share if you helped it' : `${idle} more settlements would give you a share if you helped them`);
    if (due.length === 0) return;
    const b = h('button', 'btn btn--small', box, { type: 'button', tabindex: '-1', text: here === null ? 'Available at any bench' : 'Take it' }); keepFocusOut(b); b.disabled = here === null;
    b.addEventListener('click', () => { if (here !== null) intents.takeShares(here); });
  };
  const drawStore = (): void => {
    const all = storesOf(state.inv?.goods ?? {});
    store.replaceChildren();
    if (!AT_HOME) drawShares();
    if (all.length === 0) { div('craft__empty', store, AT_HOME ? 'Nothing yet. Red stone in the banks of the Lark, a fallen ash, nettles under a wall: press F, and it is yours. What you take is still there for everybody else.' : 'You have no materials yet. Mine iron from rocks, cut fir trees and gather flax with F, or hunt animals for hides. The Vhar also drop materials.'); return; }
    const grid = div('craft__grid', store);
    for (const { m, n } of all) {
      const r = h('button', 'craft__row', grid, { type: 'button', tabindex: '-1' }); keepFocusOut(r);
      div(`craft__pic craft__pic--big ${goodIcon(m.id)}`, r); const t = div('craft__rowText', r); div('craft__rowName', t, m.name); div('craft__rowSub', t, m.good); div('craft__rowN', r, String(n));
      ui.tips.attach(r, (into) => { materialTip(into, m, n); tipCoins(into, 'Sells for, each', worthOf(m)); if (shop.open) tipText(into, 'Click to sell one. Shift+click to sell all', 'is-dim'); return true; }, 'top');
      r.addEventListener('click', (e) => { if (shop.open) intents.sell(m.id, e.shiftKey ? n : 1); });
    }
    div('craft__storeNote', store, 'You can store up to 999 of each. Stores take no space in your bag.');
  };
  const worthOf = (m: MaterialDef): number => GOODS[m.id]!.worth;

  const open = (p: Page, npc: number | null): void => { page = p; at = npc; dirty = true; ui.windows.toggle('craft', true); };
  ui.on('local:workshop', ({ npc, trade }) => { const o = ordersFor(state.tales, trade)[0]; forOrder = o && state.crafts.now.includes(trade) ? o.tale : null; if (quick && !forOrder) { quick.begin(); open('make', npc); } else open(forOrder ? trade : openAt(trade), npc); });
  for (const e of ['local:crafts', 'local:inventory', 'local:tales', 'level'] as const) ui.on(e, () => { dirty = true; });
  ui.on('local:crafts', () => { const o = isTrade(page) && forOrder === null && state.crafts.now.includes(page) && state.crafts.trades[page] === 0 ? ordersFor(state.tales, page)[0] : undefined; if (o) forOrder = o.tale; });
  ui.on('crafted', (ev) => { if (ev.tale === undefined) quick?.made(ev.item); });
  ui.on('marked', () => { begun = -1e9; dirty = true; });
  ui.on('local:mark', ({ id }) => { marks?.show(id); open('marks', null); });
  ui.on('crafted', (ev) => { begun = -1e9; last = { uid: ev.item.uid, to: ev.tale === undefined ? null : waits ?? 'them', until: performance.now() + MADE_MS }; dirty = true; if (ev.tale) forOrder = null; if (win.open && !ui.calm) animate(shown, [{ filter: 'brightness(1.8)' }, { filter: 'none' }], 520); });

  let stood = false, busy = false, ran = false;
  return {
    get open() { return win.open; },
    pick() { return false; },
    act() { if (page === 'make') quick?.act(); else if (page === 'marks') marks?.act(); else if (isTrade(page) && state.crafts.now.includes(page)) doIt(); else if (isTrade(page) && at !== null && !learn.hidden) learn.querySelector('button')?.click(); },
    toggle() { if (win.open) { ui.windows.toggle('craft', false); return; } if (quick) { quick.begin(); open('make', null); return; } open(state.crafts.now.find((t) => near(t) !== null) ?? state.crafts.now[0] ?? 'stores', null); },
    stores() { open('stores', null); },
    update() {
      if (!win.open) return;
      // Walked away from whoever let me in: the page stays, the leave to begin does not.
      if (at !== null) { const e = state.entities.get(at), me = state.me; if (!e || !me || Math.hypot(e.x - me.x, e.z - me.z) > 8) { ui.windows.toggle('craft', false); return; } }
      if (state.self?.combat && state.me?.state === 'combat') { ui.windows.toggle('craft', false); return; }
      if (page !== 'stores') { const here = near(isTrade(page) ? page : 'smith') !== null, b = atWork(), c = state.cast !== null; if (c !== ran) { ran = c; dirty = true; } if (here !== stood || b !== busy) { stood = here; busy = b; dirty = true; } }
      if (last && performance.now() > last.until) { last = null; dirty = true; }
      if (!dirty) return;
      dirty = false;
      const t = isTrade(page) ? page : null, mine = t !== null && state.crafts.now.includes(t);
      win.setTitle(quick ? 'Crafting' : t ? TRADES[t].name : 'Stores');
      drawTabs(); order.hidden = true; learn.hidden = t === null || mine; work.hidden = !mine; store.hidden = page !== 'stores'; if (marks) marks.el.hidden = page !== 'marks'; if (quick) quick.el.hidden = page !== 'make';
      if (page === 'make') quick?.draw(); else if (page === 'marks') marks?.draw(); else if (t === null) drawStore(); else { drawOrder(t); if (mine) drawWork(t); else drawLearn(t); }
    },
  };
}
