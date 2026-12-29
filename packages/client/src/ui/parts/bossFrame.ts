import { AT_HOME, DUNGEONS } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import { animate, div, flagOf, numberOf, shownOf, textOf } from '../dom.ts';
import { foeIcon, iconClass } from '../icons/index.ts';
import { amount } from '../logic/format.ts';
import { enemyDef, rankOf } from '../logic/levels.ts';
import type { Part, Ui } from '../ui.ts';
import { createEnemyCast } from './enemyCast.ts';
import { createGauge } from './gauge.ts';
import type { InterruptWatch } from './interrupt.ts';
import type { TopStack } from './topStack.ts';

const PX = 88;
/** With whom he is after, and what is on him, hanging below. */
const BELOW_PX = 40;
/** From here on he is everybody's business, target or not. */
const NEAR_M = 55, LEAVE_M = 70, LOOK_MS = 250;
/** The empty bar stays for a moment: that is the sight everybody fought for. */
const DEAD_MS = 2500;

export interface BossFrame extends Part { readonly shown: boolean; /** Whom it shows, -1 for nobody. */ readonly id: number }

/** The world boss across the top: seen by everyone who is there, whoever they are fighting. */
export function createBossFrame(ui: Ui, parent: HTMLElement, stack: TopStack, interrupt: InterruptWatch): BossFrame {
  const { state } = ui.g;
  const el = div('boss', parent);
  const shown = shownOf(el);
  shown(false);
  const art = div('boss__art ic', el);
  const body = div('boss__body', el);
  const head = div('boss__head', body);
  const name = textOf(div('boss__name', head)), title = textOf(div('boss__title', head));
  const hp = createGauge('boss__hp', body);
  for (const q of [25, 50, 75]) div('boss__notch', hp.el).style.left = `${q}%`;
  const left = numberOf(div('boss__num', hp.el), amount), pct = numberOf(div('boss__pct', hp.el), (v) => `${v}%`);
  const cast = createEnemyCast(body, 'ec--boss');
  const casting = flagOf(el, 'is-casting');

  let id = -1, look = 0, goneAt = 0, last = 0, on = false;
  /** World bosses, and in a dungeon whoever its script calls one, from the first blow on. */
  const isBoss = (e: ClientEntity): boolean => { const d = state.dungeon; return d ? DUNGEONS[d.id].bosses.some((b) => (b.enemy === e.def || b.twin?.enemy === e.def) && (e.state === 'combat' || d.bosses[b.id] === 'fight')) : rankOf(e) === 'boss'; };
  const find = (now: number): ClientEntity | null => {
    const me = state.me;
    if (!me) return null;
    // Of two who are one boss, the one I am after.
    const mine = state.targetId === null || state.targetId === id ? undefined : state.entities.get(state.targetId);
    if (mine && mine.kind === 'enemy' && mine.state !== 'dead' && isBoss(mine)) return mine;
    const now_ = id < 0 ? undefined : state.entities.get(id);
    // A hall is hardly larger than that: whoever has woken at its door has left the fight, and the plate goes when he has walked back to his place.
    if (now_ && now_.state !== 'dead' && Math.hypot(now_.x - me.x, now_.z - me.z) < LEAVE_M && (AT_HOME || !state.dungeon || isBoss(now_) || now_.state === 'evade')) return now_;
    if (now_?.state === 'dead' && now < goneAt) return now_;
    if (now < look) return null;
    look = now + LOOK_MS;
    for (const e of state.entities.values()) if (e.kind === 'enemy' && e.state !== 'dead' && isBoss(e) && Math.hypot(e.x - me.x, e.z - me.z) < NEAR_M) return e;
    return null;
  };

  return {
    get shown() { return on; },
    get id() { return id; },
    update(dt, now, srv) {
      const e = find(now);
      on = e !== null;
      shown(on);
      stack.set('boss', on ? PX : 0, e && state.targetId === e.id ? BELOW_PX : 0);
      if (!e) { id = -1; return; }
      const f = e.maxHp > 0 ? e.hp / e.maxHp : 0;
      if (e.id !== id) {
        id = e.id; last = e.hp;
        art.className = `boss__art ${foeIcon(e.def)}`;
        hp.snap(f);
        if (!ui.calm) animate(el, [{ opacity: 0, scale: '.6 1' }, { opacity: 1, scale: '1.02 1', offset: 0.7 }, { scale: '1 1' }], 380);
      }
      if (e.state !== 'dead') goneAt = now + DEAD_MS;
      if (last - e.hp > e.maxHp * 0.01 && !ui.g.settings.reduceFlashing) hp.flash(170);
      last = e.hp;
      name(e.name);
      title(e.state === 'dead' ? 'Defeated' : e.auras.some((a) => a.id === 'on_his_knees') ? 'On his knees: beat the other one, quickly' : e.state === 'evade' ? 'Returning, immune' : `${enemyDef(e)?.title ?? 'Boss'}${AT_HOME ? `, level ${e.level}` : ''}`);
      hp.update(f, dt);
      left(e.hp);
      pct(f > 0 ? Math.max(1, Math.round(f * 100)) : 0);
      const mine = state.targetId === e.id;
      cast.update(e.state === 'dead' ? null : e.cast, srv, mine ? interrupt.key : '', mine && interrupt.far);
      casting(cast.visible);
    },
  };
}
