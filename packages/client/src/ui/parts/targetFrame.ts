import { AT_HOME, CLASSES, MELEE_RANGE, type ClassId } from '@frontier/shared';
import { BLOWS, deepOn, gapWords, powerOf, standsTo } from '@frontier/shared/frontline';
import type { ClientEntity } from '../../contracts.ts';
import { animate, div, flagOf, numberOf, oneOf, shownOf, textOf } from '../dom.ts';
import { foeIcon, iconClass } from '../icons/index.ts';
import { hasCompany } from '../logic/contested.ts';
import { amount } from '../logic/format.ts';
import { affixOf, affixWord, enemyDef, RANK_NAMES, rankOf } from '../logic/levels.ts';
import { threatView, type ThreatInput, type ThreatView } from '../logic/threat.ts';
import type { Part, Ui } from '../ui.ts';
import { createAuraBar } from './auras.ts';
import { createEnemyCast } from './enemyCast.ts';
import { createGauge } from './gauge.ts';
import type { InterruptWatch } from './interrupt.ts';
import { createRating } from './rating.ts';
import { tipText, tipTitle } from './tooltip.ts';

/** `framed`: whoever has a bar of his own across the top. Only what that bar lacks is shown for him. */
export function createTargetFrame(ui: Ui, interrupt: InterruptWatch, framed: () => number): Part {
  const { state } = ui.g;
  const root = div('uf uf--target', ui.layers.dock);
  root.hidden = true;
  const plate = div('uf__plate', root);
  const head = div('uf__head', plate);
  const name = textOf(div('uf__name', head)), title = textOf(div('uf__title', head));
  const hp = createGauge('uf__hp', plate);
  const hpNow = numberOf(div('uf__num', hp.el), amount), hpPct = numberOf(div('uf__max', hp.el), (v) => `${v}%`);
  const foot = div('uf__foot', plate);
  const footText = textOf(foot);
  const cast = createEnemyCast(plate, 'ec--frame');
  const medal = div('uf__medal', root);
  const emblem = div('uf__emblem ic', medal);
  const rating = createRating('uf__level', medal);
  if (!AT_HOME) ui.tips.attach(rating.el, (into) => {
    const t = state.target, me = state.me; if (!t || !me) return false;
    const his = powerOf(t.level), mine = powerOf(me.level), gap = t.hostile ? gapWords(his, mine) : '';
    tipTitle(into, `Power ${his}`); if (t.hostile) tipText(into, `${standsTo(his, mine).word}. You have ${mine}.`);
    if (gap) tipText(into, `${gap}. Better gear brings you closer.`, 'is-dim');
    if (t.hostile && deepOn() && rankOf(t) === 'normal' && t.level - me.level >= BLOWS.from) tipText(into, 'It winds up for heavy attacks against you. Step out of them: when it misses it is off balance for a moment, stunned, and takes 30% more damage.', 'is-dim');
    return true;
  });

  // What it is doing to whom: the tab above the frame.
  const tabs = div('uf__tabs', root);
  const threatEl = div('threat', tabs);
  const threatFill = div('threat__fill', threatEl);
  const threatLabel = textOf(div('threat__label', threatEl)), threatPct = textOf(div('threat__pct', threatEl));
  const threatTone = oneOf(threatEl, 'is-'), threatShown = shownOf(threatEl);
  const totEl = div('tot', tabs);
  const totName = textOf(div('tot__name', totEl)), totShown = shownOf(totEl);
  const totHp = createGauge('tot__hp', totEl, false);
  const auras = createAuraBar(ui, root, 'uf__auras', 9);

  const shown = shownOf(root), hostile = flagOf(root, 'is-hostile'), dead = flagOf(root, 'is-dead'), casting = flagOf(root, 'is-casting'), moved = flagOf(root, 'is-framed');
  let key = '', id = -1, lastHp = 0, lastTone = '', lastThreat = -1, lastTot = -1;
  const input: ThreatInput = { pct: 0, engaged: false, onMe: false, tank: false, melee: false, contested: false };
  const view: ThreatView = { tone: 'none', label: '', fill: 0 };

  const present = (t: ClientEntity) => {
    const k = `${t.kind}:${t.def}`;
    if (k !== key) {
      key = k;
      emblem.className = `uf__emblem ${t.kind === 'player' ? iconClass('cl', t.def) : foeIcon(t.def)}`;
      root.dataset.rank = t.kind === 'enemy' ? rankOf(t) : 'normal';
      root.style.setProperty('--class', t.kind === 'player' ? CLASSES[t.def as ClassId]?.color ?? '' : '');
    }
    // How it fights now matters more than what it is called.
    const affix = t.kind === 'enemy' ? affixOf(t) : null;
    title(affix ? affixWord(affix) : enemyDef(t)?.title ?? (t.kind === 'enemy' ? RANK_NAMES[rankOf(t)] : ''));
    if ((root.dataset.affix ?? '') !== (affix ?? '')) root.dataset.affix = affix ?? '';
  };

  const updateThreat = (t: ClientEntity) => {
    const me = state.me!;
    const victim = t.target === null ? undefined : state.entities.get(t.target);
    input.pct = state.self?.threat ?? 0;
    input.engaged = t.hostile && t.kind === 'enemy' && t.state === 'combat' && t.target !== null;
    input.onMe = t.target === me.id;
    input.tank = state.classId === 'warrior';
    input.melee = Math.hypot(t.x - me.x, t.z - me.z) - (enemyDef(t)?.radius ?? 0) <= MELEE_RANGE + 0.8;
    input.contested = hasCompany(state);
    threatView(input, view);
    threatShown(view.tone !== 'none');
    if (view.tone !== 'none') {
      threatTone(view.tone);
      threatLabel(view.label);
      const pct = Math.round(view.fill * 100);
      if (pct !== lastThreat) { lastThreat = pct; threatFill.style.transform = `scaleX(${pct / 100})`; }
      threatPct(view.tone === 'calm' && !input.onMe ? `${pct}%` : '');
      if (view.tone !== lastTone && (view.tone === 'danger' || view.tone === 'warn') && !ui.calm) animate(threatEl, [{ scale: 1.22 }, { scale: 1 }], 260);
    }
    lastTone = view.tone;
    const showTot = victim !== undefined && !input.onMe && victim.id !== t.id;
    totShown(showTot);
    if (showTot) {
      totName(victim.name);
      if (victim.id !== lastTot) { lastTot = victim.id; totHp.snap(victim.hp / victim.maxHp); totEl.style.setProperty('--class', CLASSES[victim.def as ClassId]?.color ?? '#ecdcb4'); }
      totHp.el.classList.toggle('is-foe', victim.hostile);
    } else lastTot = -1;
    if (showTot) totHp.update(victim.maxHp > 0 ? victim.hp / victim.maxHp : 0, 0.016);
  };

  return {
    update(dt, _now, srv) {
      const t = state.target, me = state.me;
      shown(t !== null);
      if (!t || !me) { id = -1; return; }
      moved(t.id === framed());
      present(t);
      const f = t.maxHp > 0 ? t.hp / t.maxHp : 0;
      if (t.id !== id) {
        id = t.id; lastHp = t.hp;
        hp.snap(f);
        if (!ui.calm) animate(root, [{ translate: '0 6px', opacity: 0.4 }, { translate: '0 0', opacity: 1 }], 110);
      }
      if (t.hp < lastHp && (lastHp - t.hp) / t.maxHp > 0.01 && !ui.g.settings.reduceFlashing) hp.flash(170);
      lastHp = t.hp;
      name(t.name);
      rating.level(t.level);
      rating.against(t.level, t.hostile ? me.level : null);
      hostile(t.hostile);
      dead(t.state === 'dead');
      hp.update(f, dt);
      hpNow(t.hp);
      hpPct(f > 0 ? Math.max(1, Math.round(f * 100)) : 0);
      cast.update(t.state === 'dead' ? null : t.cast, srv, interrupt.key, interrupt.far);
      casting(cast.visible);
      footText(cast.visible ? '' : t.state === 'dead' ? (t.lootable ? `Dead. Press ${ui.key('interact')} to loot` : 'Dead')
        : t.state === 'evade' ? 'Returning home, immune' : t.kind === 'player' ? CLASSES[t.def as ClassId]?.role ?? '' : t.kind === 'npc' ? 'Friendly' : AT_HOME || !t.hostile ? (t.state === 'combat' ? '' : 'Not fighting') : standsTo(powerOf(t.level), powerOf(me.level)).word);
      if (t.state === 'dead') { threatShown(false); totShown(false); lastTone = ''; } else updateThreat(t);
      auras.update(t.auras, srv);
    },
  };
}
