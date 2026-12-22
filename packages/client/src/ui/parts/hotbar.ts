import { abilitiesForClass, CLASSES, RANK_NAMES, type ClassId, type PlayerAbilityDef, type WireAura } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';
import { animate, div, flagOf, h, keepFocusOut, textOf, varOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { cooldownText } from '../logic/format.ts';
import { nextRank, slotLesson } from '../logic/lessons.ts';
import { auraDamage } from '../logic/power.ts';
import { outOfRange, sweepOf, type Sweep, type SweepInput } from '../logic/slot.ts';
import { describe, facts, overTime } from '../logic/tooltip.ts';
import type { Part, Ui } from '../ui.ts';
import type { InterruptWatch } from './interrupt.ts';
import { tipFacts, tipText, tipTitle } from './tooltip.ts';

interface Slot {
  el: HTMLButtonElement;
  def: PlayerAbilityDef | null;
  /** Aura this button toggles, e.g. Defensive Stance. */
  toggles: string | null;
  sweep(p: number): void;
  count(t: string): void;
  key(t: string): void;
  sweeping(v: boolean): void;
  cooling(v: boolean): void;
  poor(v: boolean): void;
  far(v: boolean): void;
  queued(v: boolean): void;
  on(v: boolean): void;
  locked(v: boolean): void;
  /** Not learned, but my trainer would teach it to me now. */
  teach(v: boolean): void;
  hint(v: boolean): void;
  lock(t: string): void;
  ring: HTMLElement;
  wasCooling: boolean;
}

/** Shot, not swung: such weapons need a steady hand (the server's autoAttack.ts holds them back on the move). */
const isShot = (c: ClassId): boolean => CLASSES[c].auto.range > 6;

const hasAura = (auras: readonly WireAura[], id: string): boolean => { for (const a of auras) if (a.id === id) return true; return false; };

export function createHotbar(ui: Ui, bar: HTMLElement, interrupt: InterruptWatch): Part {
  const { state, intents } = ui.g;
  const root = div('hb__row', bar);
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', 'Abilities');
  let slots: Slot[] = [];
  let auto: Slot | null = null;
  const byAbility = new Map<string, Slot>();
  let cls: ClassId | null = null;

  const build = (icon: string, label: string, extra = ''): Slot => {
    const el = h('button', `hb__slot ${extra}`, root, { type: 'button', tabindex: '-1', 'aria-label': label });
    keepFocusOut(el);
    const face = div('hb__face', el);
    div(`hb__art ${icon}`, face);
    const sweep = div('hb__sweep', face);
    div('hb__frame', el);
    const ring = div('hb__ring', el);
    const count = div('hb__count', el), key = div('hb__key', el);
    const lock = div('hb__lock', el);
    div(iconClass('gl', 'lock'), lock);
    return {
      el, ring, def: null, toggles: null, wasCooling: false,
      sweep: varOf(sweep, '--p', 180), count: textOf(count), key: textOf(key), lock: textOf(div('hb__lv', lock)),
      sweeping: flagOf(el, 'is-sweeping'), cooling: flagOf(el, 'is-cooling'), poor: flagOf(el, 'is-poor'), far: flagOf(el, 'is-far'),
      queued: flagOf(el, 'is-queued'), on: flagOf(el, 'is-on'), locked: flagOf(el, 'is-locked'), teach: flagOf(el, 'is-teach'), hint: flagOf(el, 'is-hint'),
    };
  };

  const rebuild = (c: ClassId) => {
    cls = c;
    root.replaceChildren();
    byAbility.clear();
    const autoDef = CLASSES[c].auto;
    auto = build(iconClass('ab', `auto_${c}`), 'Auto-attack', 'hb__slot--auto');
    auto.key(ui.key('toggleAuto'));
    auto.el.addEventListener('click', () => intents.toggleAuto());
    ui.tips.attach(auto.el, (into) => {
      tipTitle(into, 'Auto-attack');
      tipFacts(into, [autoDef.range > 5 ? `${autoDef.range} m range` : 'Melee', `every ${(autoDef.intervalMs / 1000).toFixed(1)} sec`]);
      tipText(into, `Keep attacking your target between abilities. ${autoDef.resourceGain > 0 ? `Each hit builds ${autoDef.resourceGain} ${CLASSES[c].resource.name}.` : ''}`);
      if (isShot(c)) tipText(into, 'Waits while you are walking.');
      tipText(into, state.self?.auto ? 'On' : 'Off', 'is-dim');
      return true;
    });
    slots = abilitiesForClass(c).map((def) => {
      const s = build(iconClass('ab', def.id), def.name);
      s.def = def;
      const toggle = def.effects.find((e) => e.t === 'toggleAura');
      s.toggles = toggle?.t === 'toggleAura' ? toggle.aura : null;
      s.el.dataset.school = def.school;
      s.key(ui.key(`slot${def.slot}` as ActionId));
      s.el.addEventListener('click', () => intents.castSlot(def.slot));
      ui.tips.attach(s.el, (into) => {
        const known = state.self?.known ?? {}, rank = known[def.id] ?? 0, level = state.me?.level ?? 1;
        const stats = { power: state.self?.stats.power ?? 0, done: auraDamage(state.me?.auras ?? []), rank }, next = nextRank(c, known, def.id), lesson = slotLesson(c, known, def.id, level);
        // Only what can get better has a rank worth naming.
        tipTitle(into, rank > 1 || next ? `${def.name} ${RANK_NAMES[rank]}` : def.name);
        tipFacts(into, facts(def));
        tipText(into, describe(def, stats));
        const more = overTime(def, stats);
        if (more) tipText(into, more);
        if (rank === 0) tipText(into, lesson?.t === 'now' ? 'Your trainer can teach you this now' : `Learn from your trainer at level ${lesson?.level ?? def.levelReq}`, lesson?.t === 'now' ? 'is-gold' : 'is-warn');
        else if (next) tipText(into, next.level <= level ? `Your trainer can teach you rank ${RANK_NAMES[next.rank]} now` : `Rank ${RANK_NAMES[next.rank]} from level ${next.level}`, next.level <= level ? 'is-gold' : 'is-dim');
        return true;
      });
      byAbility.set(def.id, s);
      return s;
    });
  };

  const press = (s: Slot | undefined) => {
    if (!s) return;
    animate(s.el, ui.calm ? [{ filter: 'brightness(1.6)' }, { filter: 'none' }]
      : [{ transform: 'translateY(4px) scale(.93)', filter: 'brightness(1.75)' }, { transform: 'translateY(3px) scale(.95)', filter: 'brightness(1.25)', offset: 0.45 }, { transform: 'none', filter: 'none' }], 190);
  };
  ui.on('local:cast', (ev) => press(byAbility.get(ev.abil)));
  // Refused by the server: the sweep is already gone. No "ready" pulse for something that never happened.
  ui.on('local:rollback', (ev) => { const s = byAbility.get(ev.abil); if (s) s.wasCooling = false; });
  ui.on('local:castFail', (ev) => {
    const s = byAbility.get(ev.abil);
    if (s && !ui.calm) animate(s.el, [0, -4, 4, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 200);
  });

  // A lesson learned: the button wakes up, so the eye knows where the new thing is.
  ui.on('learned', (ev) => {
    const s = byAbility.get(ev.abil);
    if (!s) return;
    animate(s.ring, ui.calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.7)' }], 900);
    if (!ui.calm) animate(s.el, [{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'none' }], 520, 'cubic-bezier(.3,1.5,.5,1)');
  });

  /** What is learned changes seldom; asking the lessons every frame would be waste. */
  let known: unknown = null, level = -1;
  const lock = (c: ClassId, lvl: number) => {
    const have = state.self!.known;
    if (have === known && lvl === level) return;
    known = have; level = lvl;
    for (const s of slots) {
      const l = slotLesson(c, have, s.def!.id, lvl), locked = !have[s.def!.id];
      s.locked(locked);
      s.teach(locked && l?.t === 'now');
      s.lock(locked ? (l?.t === 'now' ? 'Learn' : `Lv ${l?.level ?? s.def!.levelReq}`) : '');
    }
  };

  const input: SweepInput = { srv: 0, gcd: false, gcdStart: 0, gcdEnd: 0, cdEnd: 0, cdMs: 0 };
  const sweep: Sweep = { p: 1, left: 0, cooling: false };

  return {
    update(_dt, _now, srv) {
      const me = state.me, self = state.self, c = state.classId;
      if (!me || !self || !c) return;
      if (c !== cls) { rebuild(c); known = null; }
      lock(c, me.level);
      const t = state.target, queued = state.queued;
      const stopIt = interrupt.key !== '' && !interrupt.far && !!t?.cast?.interruptible && t.hostile && srv < t.cast.end;
      input.srv = srv; input.gcdStart = state.gcdStart; input.gcdEnd = state.gcdEnd;
      for (const s of slots) {
        const def = s.def!;
        const locked = !self.known[def.id];
        input.gcd = def.gcd; input.cdEnd = state.cooldownEnd(def.id); input.cdMs = def.cooldownMs;
        sweepOf(input, sweep);
        s.sweeping(sweep.p < 1 && !locked);
        s.sweep(sweep.p);
        s.cooling(sweep.cooling);
        s.count(locked ? '' : cooldownText(sweep.left));
        if (s.wasCooling && !sweep.cooling && !locked) {
          animate(s.ring, ui.calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(.86)' }, { opacity: 0, transform: 'scale(1.42)' }], 420);
        }
        s.wasCooling = sweep.cooling;
        s.poor(!locked && def.cost > self.res);
        s.far(!locked && outOfRange(def, me, t));
        s.queued(queued === def.id);
        s.on(s.toggles !== null && hasAura(me.auras, s.toggles));
        s.hint(stopIt && def.id === interrupt.abil);
      }
      auto?.on(self.auto);
      // Still on, but nothing will fly before I stand still.
      auto?.poor(self.auto && me.speed > 0.5 && isShot(c));
    },
  };
}
