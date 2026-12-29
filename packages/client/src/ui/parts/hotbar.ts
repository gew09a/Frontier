import { ABILITIES, BAR_ROW, BAR_SLOTS, CLASSES, GOOD_COOLDOWN, moved, type Ability, type BarEntry, type ClassId, type WireAura } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, textOf, varOf } from '../dom.ts';
import { goodIcon, iconClass } from '../icons/index.ts';
import { secondRowUsed, slotAction } from '../logic/barKeys.ts';
import { liesThere, type Lies } from '../logic/entry.ts';
import { cooldownText } from '../logic/format.ts';
import { outOfRange, sweepOf, type Sweep, type SweepInput } from '../logic/slot.ts';
import type { Part, Ui } from '../ui.ts';
import { abilityTip } from '../windows/abilityTip.ts';
import { goodTip } from '../windows/goods.ts';
import { entryIcon, type Drag } from './drag.ts';
import type { Eating } from './eating.ts';
import type { InterruptWatch } from './interrupt.ts';
import { tipFacts, tipText, tipTitle } from './tooltip.ts';

interface Slot {
  readonly i: number;
  readonly el: HTMLButtonElement;
  entry: BarEntry;
  lies: Lies;
  /** Aura this button toggles, e.g. Defensive Stance. */
  toggles: string | null;
  /** Auras that light it up: something it gets for nothing right now. */
  lit: boolean;
  art(cls: string): void;
  sweep(p: number): void;
  count(t: string): void;
  key(t: string): void;
  many(t: string): void;
  sweeping(v: boolean): void;
  cooling(v: boolean): void;
  poor(v: boolean): void;
  far(v: boolean): void;
  queued(v: boolean): void;
  on(v: boolean): void;
  boon(v: boolean): void;
  hint(v: boolean): void;
  empty(v: boolean): void;
  gone(v: boolean): void;
  ring: HTMLElement;
  wasCooling: boolean;
}

/** Shot, not swung: such weapons need a steady hand (the server's autoAttack.ts holds them back on the move). */
const isShot = (c: ClassId): boolean => CLASSES[c].auto.range > 6;
const hasAura = (auras: readonly WireAura[], id: string): boolean => { for (const a of auras) if (a.id === id) return true; return false; };
const EMPTY_GOOD = { potion: ['No healing draught', 'The best one you carry waits here. Herbalists and grocers sell them.'], food: ['Nothing to eat', 'The best meal you carry waits here. Eat between fights.'] } as const;

/** The action bar: two rows of twelve. What lies where is up to the player. */
export function createHotbar(ui: Ui, bar: HTMLElement, interrupt: InterruptWatch, drag: Drag, eating: Eating): Part {
  const { state, intents } = ui.g;
  const second = div('hb__row hb__row--2', bar), first = div('hb__row', bar);
  for (const [row, name] of [[first, 'Action bar'], [second, 'Second action bar']] as const) { row.setAttribute('role', 'toolbar'); row.setAttribute('aria-label', name); }
  // What hangs above the bar makes room for the second row.
  const open = flagOf(second, 'is-open'), taller = flagOf(bar.parentElement!, 'has-second-row'), arranging = flagOf(bar, 'is-arranging');

  const build = (i: number, row: HTMLElement, extra: string): Slot => {
    const el = h('button', `hb__slot ${extra}`, row, { type: 'button', tabindex: '-1' });
    keepFocusOut(el);
    const face = div('hb__face', el), art = div('hb__art', face), sweep = div('hb__sweep', face);
    div('hb__frame', el);
    const ring = div('hb__ring', el), count = div('hb__count', el), many = div('hb__n', el), key = div('hb__key', el);
    let was = '';
    return {
      i, el, ring, entry: null, lies: { k: 'none' }, toggles: null, lit: false, wasCooling: false,
      art(cls) { if (cls !== was) { was = cls; art.className = `hb__art ${cls}`; } },
      sweep: varOf(sweep, '--p', 180), count: textOf(count), key: textOf(key), many: textOf(many),
      sweeping: flagOf(el, 'is-sweeping'), cooling: flagOf(el, 'is-cooling'), poor: flagOf(el, 'is-poor'), far: flagOf(el, 'is-far'), queued: flagOf(el, 'is-queued'), on: flagOf(el, 'is-on'), boon: flagOf(el, 'is-boon'),
      hint: flagOf(el, 'is-hint'), empty: flagOf(el, 'is-empty'), gone: flagOf(el, 'is-gone'),
    };
  };

  // ── The weapon itself: always there, never moved ──
  const auto = build(-1, first, 'hb__slot--auto');
  auto.el.setAttribute('aria-label', 'Auto-attack');
  ui.onKeys(() => auto.key(ui.key('toggleAuto')));
  auto.el.addEventListener('click', () => intents.toggleAuto());
  ui.tips.attach(auto.el, (into) => {
    const c = state.classId;
    if (!c) return false;
    const d = CLASSES[c].auto;
    tipTitle(into, 'Auto-attack');
    tipFacts(into, [d.range > 5 ? `${d.range} m range` : 'Melee', `every ${(d.intervalMs / 1000).toFixed(1)} sec`]);
    tipText(into, `Keep attacking your target between abilities. ${d.resourceGain > 0 ? `Each hit builds ${d.resourceGain} ${CLASSES[c].resource.name}.` : ''}`);
    if (isShot(c)) tipText(into, 'Waits while you are walking.');
    tipText(into, state.self?.auto ? 'On' : 'Off', 'is-dim');
    return true;
  });

  const slots = Array.from({ length: BAR_SLOTS }, (_, i): Slot => {
    const s = build(i, i < BAR_ROW ? first : second, i < BAR_ROW ? '' : 'hb__slot--small');
    ui.onKeys(() => s.key(ui.key(slotAction(i))));
    s.el.dataset.slot = String(i);
    s.el.addEventListener('click', () => intents.useSlot(i));
    // In a fight the other button is for looking around, and a slip must not cost an ability.
    s.el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (s.entry !== null && !state.self?.combat) { ui.tips.hide(); intents.setBar(moved(state.bar, s.entry, i, null)); } });
    drag.source(s.el, () => (s.entry !== null && !state.self?.combat ? { entry: s.entry, from: i } : null));
    drag.target(s.el, i);
    ui.tips.attach(s.el, (into) => {
      if (drag.held) return false;
      const { lies } = s, hint = state.self?.combat ? '' : 'Drag to move. Right-click to take it off the bar';
      if (lies.k === 'none') return false;
      if (lies.k === 'ability') return abilityTip(into, ui, lies.id, hint);
      if (lies.def) { goodTip(into, ui, lies.def, state.inv?.goods[lies.def.id] ?? 0, hint); return true; }
      const [name, text] = EMPTY_GOOD[lies.quick ?? 'potion'];
      tipTitle(into, name); tipText(into, text); tipText(into, hint, 'is-dim');
      return true;
    });
    return s;
  });
  /** For whoever listens to events: where this ability lies. The first place wins, as with the keys. */
  const byAbility = (id: string): Slot | undefined => slots.find((s) => s.entry === id);

  const press = (s: Slot | undefined, went = true) => {
    if (!s) return;
    if (!went) { if (!ui.calm) animate(s.el, [0, -4, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 200); return; }
    animate(s.el, ui.calm ? [{ filter: 'brightness(1.6)' }, { filter: 'none' }]
      : [{ transform: 'translateY(4px) scale(.93)', filter: 'brightness(1.75)' }, { transform: 'translateY(3px) scale(.95)', filter: 'brightness(1.25)', offset: 0.45 }, { transform: 'none', filter: 'none' }], 190);
  };
  ui.on('local:cast', (ev) => press(byAbility(ev.abil)));
  // Refused by the server: the sweep is already gone. No "ready" pulse for something that never happened.
  ui.on('local:rollback', (ev) => { const s = byAbility(ev.abil); if (s) s.wasCooling = false; });
  ui.on('local:castFail', (ev) => press(byAbility(ev.abil), false));
  ui.on('local:useGood', (ev) => {
    const s = slots.find((x) => x.entry === ev.entry), lies = s?.lies;
    if (!s || lies?.k !== 'good') return;
    if (lies.def) { press(s, eating.use(lies.def)); return; }
    ui.g.bus.emit({ e: 'local:notice', text: EMPTY_GOOD[lies.quick ?? 'potion'][0], kind: 'error' });
    press(s, false);
  });

  /** A lesson or a talent brought something new: its place wakes up, so the eye knows where it is. */
  const wake = (s: Slot) => {
    animate(s.ring, ui.calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.7)' }], 900);
    if (!ui.calm) animate(s.el, [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'none' }], 520, 'cubic-bezier(.3,1.5,.5,1)');
  };
  let fresh: string[] = [];
  ui.on('learned', (ev) => { fresh.push(ev.abil); });
  // One of my talents has made something ready before its time.
  ui.on('proc', () => { for (const s of slots) if (s.wasCooling && s.lies.k === 'ability' && state.cooldownEnd(s.lies.id) <= state.serverNow()) { s.wasCooling = false; wake(s); } });

  const lay = (s: Slot, entry: BarEntry) => {
    if (entry === s.entry) return;
    s.entry = entry;
    s.wasCooling = false;
    const def = entry === null ? undefined : ABILITIES[entry], toggle = def?.effects.find((e) => e.t === 'toggleAura');
    s.toggles = toggle?.t === 'toggleAura' ? toggle.aura : null;
    if (def) s.el.dataset.school = def.school; else delete s.el.dataset.school;
    s.empty(entry === null);
    if (entry === null) { s.art(''); s.count(''); s.many(''); s.sweeping(false); s.cooling(false); s.poor(false); s.far(false); s.queued(false); s.on(false); s.boon(false); s.hint(false); s.gone(false); }
  };
  /** Icon, name and number of what lies there; asked again when the bar, the bag or my level changes. */
  const look = (s: Slot, level: number) => {
    s.lies = liesThere(s.entry, state.inv?.goods ?? {}, level);
    const { lies } = s;
    if (lies.k === 'none') { s.el.setAttribute('aria-label', `Place ${s.i + 1}, empty`); return; }
    if (lies.k === 'ability') { s.art(iconClass('ab', lies.id)); s.many(''); s.el.setAttribute('aria-label', ABILITIES[lies.id]!.name); return; }
    const n = lies.def ? state.inv?.goods[lies.def.id] ?? 0 : 0;
    s.art(lies.def ? goodIcon(lies.def.id) : entryIcon(s.entry!));
    s.many(n > 0 ? String(n) : '');
    s.gone(n === 0);
    s.el.setAttribute('aria-label', lies.def?.name ?? EMPTY_GOOD[lies.quick ?? 'potion'][0]);
  };

  let dirty = true, cls: ClassId | null = null, level = -1, shown: readonly BarEntry[] | null = null;
  ui.on('local:inventory', () => { dirty = true; });
  const input: SweepInput = { srv: 0, gcd: false, gcdStart: 0, gcdEnd: 0, cdEnd: 0, cdMs: 0 };
  const sweep: Sweep = { p: 1, left: 0, cooling: false };

  const drawAbility = (s: Slot, id: string, stopIt: boolean) => {
    const self = state.self!, me = state.me!, def: Ability | null = state.ability(id), known = !!self.known[id];
    s.gone(!known || !def);
    if (!def) return;
    input.gcd = def.gcd; input.cdEnd = state.cooldownEnd(id); input.cdMs = def.cooldownMs;
    sweepOf(input, sweep);
    s.sweeping(sweep.p < 1 && known);
    s.sweep(sweep.p);
    s.cooling(sweep.cooling);
    s.count(known ? cooldownText(sweep.left) : '');
    if (s.wasCooling && !sweep.cooling && known) animate(s.ring, ui.calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(.86)' }, { opacity: 0, transform: 'scale(1.42)' }], 420);
    s.wasCooling = sweep.cooling;
    s.poor(known && (def.cost > self.res || (def.needsPet === true && self.pet === null)));
    s.far(known && outOfRange(def, me, state.target, state.zoneDef));
    s.queued(state.queued === id);
    s.on(s.toggles !== null && hasAura(me.auras, s.toggles));
    s.boon(def.using.length > 0 && !sweep.cooling);
    s.hint(stopIt && id === interrupt.abil);
  };
  const drawGood = (s: Slot, lies: Extract<Lies, { k: 'good' }>) => {
    const kind = lies.def?.kind ?? 'junk', left = lies.def ? eating.wait(kind) : 0, on = left > 0;
    s.sweeping(on);
    s.cooling(on);
    if (on && kind !== 'camp' && kind !== 'junk' && kind !== 'horse' && kind !== 'material' && kind !== 'recipe' && kind !== 'rare') s.sweep(1 - Math.min(1, left / GOOD_COOLDOWN[kind].ms));
    s.count(on ? cooldownText(left) : '');
    s.poor(kind === 'food' && state.self!.combat);
  };

  return {
    update(_dt, _now, srv) {
      const me = state.me, self = state.self, c = state.classId;
      if (!me || !self || !c) return;
      if (c !== cls) { cls = c; auto.art(iconClass('ab', `auto_${c}`)); dirty = true; }
      const now = state.bar;
      if (now !== shown) { shown = now; for (const s of slots) lay(s, now[s.i] ?? null); dirty = true; }
      if (dirty || me.level !== level) { dirty = false; level = me.level; for (const s of slots) look(s, level); }
      if (fresh.length > 0) { for (const id of fresh) { const s = byAbility(id); if (s) wake(s); } fresh = []; }
      const t = state.target, busy = drag.held !== null || ui.windows.isOpen('spellbook') || (ui.windows.isOpen('talents') && !self.combat);
      arranging(busy);
      const two = busy || secondRowUsed(now);
      open(two); taller(two);
      const stopIt = interrupt.key !== '' && !interrupt.far && !!t?.cast?.interruptible && t.hostile && srv < t.cast.end;
      input.srv = srv; input.gcdStart = state.gcdStart; input.gcdEnd = state.gcdEnd;
      for (const s of slots) if (s.lies.k === 'ability') drawAbility(s, s.lies.id, stopIt); else if (s.lies.k === 'good') drawGood(s, s.lies);
      auto.on(self.auto);
      // Still on, but nothing will fly before I stand still.
      auto.poor(self.auto && me.speed > 0.5 && isShot(c));
    },
  };
}
