import { drawFirsts, pointsWords } from '../frontline/firsts.ts';
import { schooling } from '../logic/schooling.ts';
import { AT_HOME, FIRST_TALENT_LEVEL, NO_TALENTS, TREES, coinText, knownWith, pointsIn, respecCost, resolveAbility, sameTalents, type Talents, type TalentInTree, type TreeDef, TALENTS } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { describe, facts, myView, overTime } from '../logic/abilityText.ts';
import { neighbour, nodeView, pointsLeft, refusalText, spend, unspend } from '../logic/talentView.ts';
import { coinRow } from '../parts/coins.ts';
import { tipFacts, tipText, tipTitle } from '../parts/tooltip.ts';
import type { Part, Ui } from '../ui.ts';

const COL = 56, ROW = 53, NODE = 42;
const ROLE = { tank: ['shield', 'Tank'], healer: ['mend', 'Healer'], damage: ['combat', 'Damage'] } as const;

interface Node { def: TalentInTree; el: HTMLButtonElement; look(v: string): void; badge(t: string): void; fresh(v: boolean): void }
interface Tree { def: TreeDef; el: HTMLElement; spent(t: string): void; nodes: Node[]; arrows: { from: TalentInTree; el: SVGPathElement }[] }

/** N: three trees side by side. Points are laid out first and learned together, when I say so. */
export function createTalentWindow(ui: Ui): Part {
  const { state, intents } = ui.g;
  let draft: Talents = NO_TALENTS, learned: Talents = NO_TALENTS, dirty = true, cls: string | null = null, level = -1, asking = false, focused = '';
  const win = ui.windows.create({ id: 'talents', title: 'Talents', group: 'all', modal: true, onOpen: () => { dirty = true; asking = false; if (!AT_HOME) turn(schooling(state) > 0 ? 'trees' : 'firsts'); }, onClose: () => { draft = learned; asking = false; } });
  const top = div('tal__top', win.body), left = div('tal__left', top), leftN = textOf(div('tal__n', left)), leftT = textOf(div('tal__what', left)), blurb = textOf(div('tal__blurb', top));
  const board = div('tal__trees', win.body), foot = div('tal__foot', win.body);
  // The second world: what is worth a point stands on a page behind this one, and before it while there is none yet.
  const firsts = AT_HOME ? null : div('firsts', win.body), tab = AT_HOME ? null : h('button', 'btn btn--plain tal__tab', top, { type: 'button' });
  let page: 'trees' | 'firsts' = 'trees', drawnDid: unknown = null;
  const turn = (to: 'trees' | 'firsts') => { page = to; dirty = true; drawnDid = null; };
  if (tab) { keepFocusOut(tab); tab.addEventListener('click', () => turn(page === 'trees' ? 'firsts' : 'trees')); }
  let trees: Tree[] = [];

  const note = textOf(div('tal__note', foot));
  const button = (cls2: string, text: string, act: () => void) => { const b = h('button', `btn ${cls2}`, foot, { type: 'button', text }); keepFocusOut(b); b.addEventListener('click', act); return b; };
  const forget = button('btn--plain tal__forget', '', () => { if (!asking) { asking = true; dirty = true; return; } asking = false; intents.respec(); });
  const undo = button('btn--plain', 'Undo', () => { if (asking) asking = false; else draft = learned; dirty = true; });
  const learn = button('btn--learn', 'Learn', () => { if (state.self?.combat) { ui.g.bus.emit({ e: 'local:notice', text: 'Not in the middle of a fight', kind: 'error' }); return; } intents.learnTalents(draft); });
  const forgetShown = shownOf(forget), undoShown = shownOf(undo), learnShown = shownOf(learn);
  const cost = coinRow(foot), costShown = shownOf(cost.el);

  const change = (id: string, by: 1 | -1) => {
    const c = state.classId;
    if (!c) return;
    const next = by > 0 ? spend(c, level, draft, id) : unspend(c, level, draft, learned, id), node = trees.flatMap((t) => t.nodes).find((n) => n.def.id === id);
    if (next) { draft = next; asking = false; dirty = true; if (node && !ui.calm) animate(node.el, by > 0 ? [{ scale: 1.22, filter: 'brightness(1.7)' }, { scale: 1, filter: 'none' }] : [{ scale: 0.88 }, { scale: 1 }], 200); } else if (node && !ui.calm) animate(node.el, [0, -3, 3, -2, 0].map((x) => ({ translate: `${x}px 0` })), 170);
  };

  const tip = (into: HTMLElement, d: TalentInTree): boolean => {
    const c = state.classId;
    if (!c) return false;
    const v = nodeView(c, level, draft, learned, d), gift = d.mods(1).find((m) => m.t === 'grant');
    delete into.dataset.rarity;
    tipTitle(into, d.name);
    tipFacts(into, [d.max > 1 ? `${v.rank} of ${d.max} points` : v.rank > 0 ? 'Yours' : 'One point', ...(gift ? ['New ability'] : [])]);
    if (v.rank > 0 || d.max === 1) tipText(into, d.text(Math.max(1, v.rank)));
    if (v.rank < d.max && d.max > 1) { if (v.rank > 0) tipText(into, 'With one more:', 'is-dim'); tipText(into, d.text(v.rank + 1), v.rank > 0 ? 'is-next' : ''); }
    if (gift?.t === 'grant') {
      // As it would be in my hands, with what is laid out now.
      const known = knownWith(state.self?.known ?? {}, level, { ...draft, [d.id]: 1 }), build = { classId: c, known, talents: draft }, a = resolveAbility(gift.abil, build), view = { ...myView(state), build };
      if (a) {
        const box = div('tip__gift', into);
        div(`tip__giftart ${iconClass('ab', a.id)}`, box);
        const t = div('', box);
        div('tip__gifttitle', t, a.name);
        tipFacts(t, facts(a));
        tipText(into, describe(a, view));
        const more = overTime(a, view);
        if (more) tipText(into, more);
      }
    }
    const why = v.why && v.why !== 'full' ? refusalText(d, v.why, draft) : null;
    if (why) tipText(into, why, 'is-warn');
    else if (v.why === null) tipText(into, v.fresh > 0 ? 'Click for one more. Right-click to take one back' : 'Click to put a point here', 'is-dim');
    else if (v.fresh > 0) tipText(into, 'Right-click to take one back', 'is-dim');
    return true;
  };

  const build = (list: readonly TreeDef[]) => {
    board.replaceChildren();
    trees = list.map((def): Tree => {
      const el = div('tree', board);
      el.dataset.tree = def.id;
      div(`tree__crest ${iconClass('cr', def.id)}`, el);
      const head = div('tree__head', el);
      div(`tree__role ${iconClass('gl', ROLE[def.role][0])}`, head).setAttribute('title', ROLE[def.role][1]);
      const t = div('tree__t', head);
      div('tree__name', t, def.name);
      div('tree__sub', t, ROLE[def.role][1]);
      const spent = textOf(div('tree__spent', head));
      const field = div('tree__field', el), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const rows = Math.max(...def.talents.map((d) => d.row)) + 1;
      field.style.height = `${rows * ROW}px`;
      field.style.width = `${4 * COL}px`;
      svg.setAttribute('class', 'tree__arrows');
      svg.setAttribute('viewBox', `0 0 ${4 * COL} ${rows * ROW}`);
      field.append(svg);
      const mine = def.talents.map((d) => TALENTS[d.id]!);
      const arrows = mine.filter((d) => d.needs).map((d) => {
        const from = TALENTS[d.needs!]!, x = (d.col + 0.5) * COL, y0 = (from.row + 0.5) * ROW + NODE / 2, y1 = (d.row + 0.5) * ROW - NODE / 2 - 1, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${x - 3} ${y0}H${x + 3}V${y1 - 8}H${x + 8}L${x} ${y1}L${x - 8} ${y1 - 8}H${x - 3}Z`);
        svg.append(p);
        return { from, el: p };
      });
      const nodes = mine.map((d): Node => {
        const b = h('button', 'tal', field, { type: 'button', tabindex: '-1' });
        b.dataset.talent = d.id;
        if (d.mods(1).some((m) => m.t === 'grant')) b.classList.add('is-gift');
        b.style.left = `${(d.col + 0.5) * COL - NODE / 2}px`;
        b.style.top = `${(d.row + 0.5) * ROW - NODE / 2}px`;
        keepFocusOut(b);
        const art = div('tal__face', b);
        div(`tal__art ${iconClass('tl', d.id)}`, art);
        div('tal__frame', b);
        const badge = textOf(div('tal__rank', b));
        b.addEventListener('click', () => change(d.id, 1));
        b.addEventListener('contextmenu', (e) => { e.preventDefault(); change(d.id, -1); });
        b.addEventListener('focus', () => { focused = d.id; });
        ui.tips.attach(b, (into) => tip(into, d), 'right');
        return { def: d, el: b, look: oneOf(b, 'is-'), badge, fresh: flagOf(b, 'is-fresh') };
      });
      return { def, el, spent, nodes, arrows };
    });
    focused = trees[0]!.nodes[0]!.def.id;
  };

  const KEYS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  board.addEventListener('keydown', (e) => {
    const id = (e.target as HTMLElement).dataset.talent, dir = KEYS[e.code];
    if (!id) return;
    if (dir) { const to = neighbour(trees.map((t) => t.def), id, dir[0], dir[1]); if (to) node(to)?.el.focus(); } else if (e.code === 'Space' || e.code.endsWith('Enter') || e.code === 'NumpadAdd' || e.code === 'Equal') change(id, 1);
    else if (e.code === 'Backspace' || e.code === 'Delete' || e.code === 'Minus' || e.code === 'NumpadSubtract') change(id, -1);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  const node = (id: string): Node | undefined => trees.flatMap((t) => t.nodes).find((n) => n.def.id === id);

  const draw = () => {
    const c = state.classId;
    if (!c) return;
    if (firsts && tab) {
      const did = state.self?.did;
      board.hidden = page === 'firsts'; firsts.hidden = page === 'trees'; foot.hidden = page === 'firsts';
      tab.textContent = page === 'firsts' ? 'Show talents' : `Show achievements: ${pointsWords(did)}`;
      if (page === 'firsts' && drawnDid !== did) { const at = firsts.scrollTop; drawnDid = did; drawFirsts(firsts, did); firsts.scrollTop = at; }
    }
    const n = pointsLeft(level, draft), changed = !sameTalents(draft, learned), atTrainer = state.trainer !== null, any = Object.keys(learned).length > 0;
    leftN(String(Math.max(0, n)));
    leftT(level < FIRST_TALENT_LEVEL ? (AT_HOME ? `The first point comes at level ${FIRST_TALENT_LEVEL}` : 'points') : n === 1 ? 'point to spend' : 'points to spend');
    left.classList.toggle('is-none', n <= 0);
    const main = trees.map((t) => ({ t, n: pointsIn(t.def, draft) })).sort((a, b) => b.n - a.n)[0]!;
    blurb(main.n > 0 ? main.t.def.blurb : 'Choose from three talent trees. The talents farther down are the strongest.');
    for (const t of trees) {
      const own = pointsIn(t.def, draft);
      t.spent(String(own));
      t.el.classList.toggle('is-main', own > 0 && own === main.n);
      for (const x of t.nodes) {
        const v = nodeView(c, level, draft, learned, x.def);
        x.look(v.look === 'open' && v.why === 'points' ? 'idle' : v.look);
        x.badge(x.def.max > 1 || v.rank > 0 ? `${v.rank}/${v.max}` : '');
        x.fresh(v.fresh > 0);
        x.el.setAttribute('aria-label', `${x.def.name}, ${v.rank} of ${v.max}`);
        x.el.tabIndex = x.def.id === focused ? 0 : -1;
      }
      for (const a of t.arrows) a.el.classList.toggle('is-met', (draft[a.from.id] ?? 0) >= a.from.max);
    }
    learnShown(changed && !asking);
    undoShown(changed || asking);
    undo.textContent = asking ? 'Keep talents' : 'Undo';
    forgetShown(any && atTrainer && !changed);
    costShown(any && !changed);
    cost.set(respecCost(level));
    forget.textContent = asking ? 'Reset talents' : 'Reset talents';
    forget.classList.toggle('btn--bad', asking);
    forget.classList.toggle('btn--plain', !asking);
    note(!AT_HOME ? (asking ? 'This resets all of your talents and returns the points. You can do this as often as you like outside of combat.' : changed ? 'Press Learn to confirm your changes.' : '') : asking ? `This resets all of your talents and returns the points. It costs ${coinText(respecCost(level))}.` : changed ? 'Press Learn to confirm your changes.' : any ? (atTrainer ? 'Your trainer can make you forget, for' : 'Only your trainer can make you forget, for') : '');
  };

  ui.on('local:build', () => { dirty = true; });
  ui.on('local:trainer', () => { dirty = true; });
  return {
    update() {
      const c = state.classId, now = state.self?.talents ?? NO_TALENTS, lvl = schooling(state);
      if (!c) return;
      if (now !== learned) {
        // Learned what was laid out, or forgotten: start from there again.
        learned = now; draft = now; dirty = true;
      }
      if (!win.open) return;
      if (c !== cls) { cls = c; build(TREES[c]); dirty = true; }
      if (lvl !== level) { level = lvl; dirty = true; }
      if (page === 'firsts' && state.self?.did !== drawnDid) dirty = true;
      if (dirty) { dirty = false; draw(); }
    },
  };
}
