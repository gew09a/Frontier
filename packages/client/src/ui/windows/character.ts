import { callOf } from '../logic/schooling.ts';
import { deepOn, finePowerOf, gapNow } from '@frontier/shared/frontline';
import { AT_HOME, armorMitigation, CLASSES, CLASS_ROLES, GEAR_SLOTS, STAT_CAP, hashString, isRating, placesOf, swapPlaces, visibleGear, wearProblem, type GearRole, type GearSlot, type StatId } from '@frontier/shared';
import type { Portrait } from '../../render/portrait.ts';
import { div, h, keepFocusOut, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { amount } from '../logic/format.ts';
import { averageLevel, ROLE_NAMES, roleOf, setRole, share, spiritNote, STAT_NAMES, STAT_WHY } from '../logic/gear.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import type { Drag } from './drag.ts';
import { createItemCell, type ItemCell } from './items.ts';

const LEFT: readonly GearSlot[] = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands'], RIGHT: readonly GearSlot[] = ['waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2'], BELOW: readonly GearSlot[] = ['mainhand', 'offhand'];
const ROLE_WHY: Readonly<Record<GearRole, string>> = { damage: 'The green arrows show items that increase your damage.', tank: 'The green arrows show items that help you survive.', heal: 'The green arrows show items that improve your healing.' };
/** Radians per pixel. */
const TURN = 0.012;

/** C: who I am, what I wear, what it adds up to. */
export function createCharacterWindow(ui: Ui, drag: Drag): Part {
  const { state, intents } = ui.g;
  let dirty = true;
  const win = ui.windows.create({ id: 'character', title: 'Character', group: 'left', onOpen: () => { dirty = true; stage(); }, onClose: () => ui.tips.hide() });
  const who = div('who', win.body), emblem = div('who__emblem ic', who), whoText = div('who__text', who);
  const name = textOf(div('who__name', whoText)), role = textOf(div('who__role', whoText));
  const wish = div('who__wish', who);
  div('', wish, 'Show upgrades for');
  const roles = div('stats__roles', wish);
  const ilvl = div('who__ilvl', who), ilvlText = textOf(div('who__ilvln', ilvl));
  div('', ilvl, AT_HOME ? 'item level' : 'power');
  ui.tips.attach(ilvl, (into) => { tipTitle(into, AT_HOME ? 'Average item level' : 'Your power'); tipText(into, AT_HOME ? 'Average of all sixteen slots. Empty slots count as zero.' : `The average power of all sixteen gear slots. Basic gear has 100 power, the best gear has 170. For every 10 power an enemy has more than you, you deal ${Math.round(gapNow().per10 * 100)}% less damage to it and it deals ${Math.round(gapNow().per10 * 100)}% more damage to you.${deepOn() ? ' Enemies far above you also wind up for heavy attacks, which you can step out of.' : ''} Craft better gear at a bench to increase it.`); return true; }, 'right');

  // ── The figure, with everything it wears around it ──
  const main = div('sheet', win.body), doll = div('doll', main);
  const cols = { left: div('doll__col', doll), mid: div('doll__mid', doll), right: div('doll__col', doll) };
  const canvas = h('canvas', 'doll__figure', cols.mid, { 'aria-hidden': 'true' }), hands = div('doll__hands', cols.mid);
  const cells = {} as Record<GearSlot, ItemCell>;
  const place = (s: GearSlot, parent: HTMLElement, side: 'left' | 'right'): void => {
    const c = cells[s] = createItemCell(ui, parent, s, side, () => 'Right-click to take it off');
    c.el.classList.add('cell--worn');
    const take = (): void => { if (c.item) { ui.tips.hide(); intents.unequip(s); } };
    c.el.addEventListener('contextmenu', take);
    c.el.addEventListener('dblclick', take);
    drag.source(c, 'worn');
    // Onto this very place: which finger is my choice.
    drag.target({
      el: c.el,
      takes: (item, from, cell) => (from === 'bag' ? placesOf(item.slot).includes(s) && !!state.classId && wearProblem(item, state.classId, state.me?.level ?? 1) === null : from === 'worn' && cell !== c && !!state.inv && swapPlaces(state.inv.gear, cell.place!, s) !== null),
      drop: (item, from, cell) => { if (from === 'worn') intents.swapWorn(cell.place!, s); else intents.equip(item.uid, s); },
    }, true);
  };
  for (const s of LEFT) place(s, cols.left, 'right');
  for (const s of RIGHT) place(s, cols.right, 'right');
  for (const s of BELOW) place(s, hands, 'right');
  // Anywhere on the figure: wherever it goes.
  drag.target({ el: doll, takes: (item, from) => from === 'bag' && !!state.classId && wearProblem(item, state.classId, state.me?.level ?? 1) === null, drop: (item) => intents.equip(item.uid) });

  let portrait: Portrait | null = null, asked = false, turning: number | null = null, drawnGear: unknown = null;
  /** Made on first opening. A machine that cannot do it shows the emblem behind the canvas and nothing is missing that matters. */
  function stage(): void {
    if (asked) return;
    asked = true;
    import('../../render/portrait.ts').then(({ createPortrait }) => {
      portrait = createPortrait(canvas);
      portrait.resize(canvas.clientWidth, canvas.clientHeight);
      dirty = true;
      cols.mid.classList.add('is-live');
    }).catch((err: unknown) => { console.warn('the character window has no figure', err); });
  }
  cols.mid.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target === canvas) { turning = e.clientX; canvas.setPointerCapture(e.pointerId); } });
  cols.mid.addEventListener('pointermove', (e) => { if (turning !== null) { portrait?.turn((e.clientX - turning) * TURN); turning = e.clientX; } });
  for (const t of ['pointerup', 'pointercancel'] as const) cols.mid.addEventListener(t, () => { turning = null; });

  // ── What it adds up to ──
  const stats = div('stats', main);
  interface Row { v: Writer<string>; note: Writer<string>; el: HTMLElement }
  const stat = (k: StatId, more: () => string): Row => {
    const el = div('stats__row', stats);
    h('span', 'stats__k', el, { text: STAT_NAMES[k] });
    const v = textOf(h('span', 'stats__v', el)), note = textOf(div('stats__note', el));
    ui.tips.attach(el, (into) => { tipTitle(into, STAT_NAMES[k]); tipText(into, STAT_WHY[k]); const m = more(); if (m) tipText(into, m, 'is-dim'); return true; }, 'right');
    return { v, note, el };
  };
  const total = (k: StatId): number => Math.round(state.inv?.total[k] ?? 0);
  const fromGear = (k: StatId) => (): string => {
    const n = total(k);
    return n === 0 ? 'Your gear gives no bonus to this.' : isRating(k) ? `Your gear has ${n}. ${AT_HOME ? 'The higher your level' : 'The more power you have'}, the more it takes for the same share. No more than ${share(STAT_CAP[k])} counts.` : `${amount(n)} of it comes from your gear.`;
  };
  const group = (text: string): HTMLElement => div('stats__h', stats, text);
  group('Defense');
  const hp = stat('hp', fromGear('hp')), armor = stat('armor', fromGear('armor')), guard = stat('guard', fromGear('guard'));
  group('Damage');
  const power = stat('power', fromGear('power')), crit = stat('crit', fromGear('crit')), haste = stat('haste', fromGear('haste'));
  const mending = group('Healing');
  const spirit = stat('spirit', fromGear('spirit'));

  const buttons = new Map<GearRole, HTMLButtonElement>();
  let rolesFor = '';
  const drawRoles = (): void => {
    const c = state.classId;
    if (!c) return;
    if (rolesFor !== c) {
      rolesFor = c; roles.replaceChildren(); buttons.clear();
      for (const r of CLASS_ROLES[c]) {
        const b = h('button', 'pick', roles, { type: 'button', tabindex: '-1', text: ROLE_NAMES[r] });
        keepFocusOut(b);
        b.addEventListener('click', () => { setRole(c, r); ui.g.bus.emit({ e: 'local:inventory' }); });
        ui.tips.attach(b, (into) => { tipTitle(into, ROLE_NAMES[r]); tipText(into, ROLE_WHY[r]); return true; }, 'right');
        buttons.set(r, b);
      }
    }
    const now = roleOf(c);
    for (const [r, b] of buttons) { b.classList.toggle('is-on', r === now); b.setAttribute('aria-pressed', String(r === now)); }
  };

  ui.on('local:inventory', () => { dirty = true; });
  ui.on('level', () => { dirty = true; });
  let next = 0;
  return {
    update(dt, now) {
      if (!win.open) return;
      portrait?.update(dt);
      if (!dirty && now < next) return;
      next = now + 250;
      const me = state.me, self = state.self, cls = state.classId;
      if (!me || !self || !cls) return;
      const s = self.stats;
      name(me.name);
      role(callOf(state, CLASSES[cls].name));
      hp.v(amount(me.maxHp)); hp.note(me.hp >= me.maxHp ? 'unhurt' : `${amount(me.hp)} right now`);
      armor.v(amount(s.armor)); armor.note(`${Math.round(armorMitigation(s.armor, me.level) * 100)}% off physical hits`);
      guard.v(share(s.guard)); guard.note('off everything');
      power.v(amount(s.power)); power.note('damage and healing');
      crit.v(share(s.crit)); crit.note('of hits');
      haste.v(share(s.haste)); haste.note('quicker');
      spirit.v(share(s.spirit)); spirit.note(spiritNote(cls));
      if (!dirty) return;
      dirty = false;
      emblem.className = `who__emblem ${iconClass('cl', cls)}`;
      cols.mid.dataset.class = cls;
      // Whoever has no use for spirit only sees it when they wear some, and then without a reason to.
      mending.hidden = spirit.el.hidden = spiritNote(cls) === '' && total('spirit') === 0;
      drawRoles();
      const gear = state.inv?.gear;
      if (!gear) return;
      ilvlText(String(AT_HOME ? averageLevel(gear) : finePowerOf(gear)));
      for (const slot of GEAR_SLOTS) cells[slot].set(gear[slot]);
      cells.offhand.el.classList.toggle('is-taken', gear.mainhand?.slot === 'twohand');
      if (portrait && drawnGear !== gear) {
        drawnGear = gear;
        // Clothes are drawn by somebody else's code, and a slip there must not take the window along.
        try { portrait.dress(cls, hashString(me.name), visibleGear(gear)); } catch (err) { console.warn('the figure could not be dressed', err); portrait.dispose(); portrait = null; cols.mid.classList.remove('is-live'); }
      }
    },
  };
}
