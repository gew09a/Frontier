import { ENEMY_ABILITIES, ABILITIES, type WireCast } from '@frontier/shared';
import { div, flagOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { castText } from '../logic/format.ts';

const abilityOf = (id: string) => ENEMY_ABILITIES[id] ?? ABILITIES[id];

export interface EnemyCast {
  readonly el: HTMLElement;
  /** `key`: my interrupt's key while it is off cooldown, else ''. `far`: I would have to step closer first. */
  update(cast: WireCast | null, srv: number, key: string, far: boolean): void;
  readonly visible: boolean;
}

/**
 * Somebody else's cast bar. Two looks that cannot be confused: hot yellow with the broken bolt
 * means "stop this", cold steel behind a shield means "you cannot, so move or brace".
 */
export function createEnemyCast(parent: HTMLElement, cls: string): EnemyCast {
  const el = div(`ec ${cls}`, parent);
  el.hidden = true;
  const track = div('ec__track', el);
  const fill = div('ec__fill', track);
  const name = textOf(div('ec__name', track)), time = textOf(div('ec__time', track));
  div(`ec__mark ${iconClass('gl', 'interrupt')}`, el);
  div(`ec__mark ec__mark--shield ${iconClass('gl', 'shield')}`, el);
  const key = div('ec__key', el);
  const keyText = textOf(key), keyShown = shownOf(key);
  keyShown(false);
  const keyed = flagOf(el, 'has-key'), keyFar = flagOf(key, 'is-away');
  const shown = shownOf(el), stop = flagOf(el, 'is-stoppable'), big = flagOf(el, 'is-big');
  let id = '', start = 0, lastFill = -1;
  let visible = false;
  return {
    el,
    get visible() { return visible; },
    update(cast, srv, k, far) {
      // The bar leaves with the cast, not with the next snapshot.
      visible = cast !== null && srv < cast.end + 120;
      shown(visible);
      if (!visible || !cast) return;
      if (cast.abil !== id || cast.start !== start) {
        id = cast.abil; start = cast.start; lastFill = -1;
        const def = abilityOf(id);
        name(def?.name ?? 'Casting');
        big(def?.fx.tier === 'large');
      }
      stop(cast.interruptible);
      const f = Math.round(Math.max(0, Math.min(1, (srv - cast.start) / Math.max(1, cast.end - cast.start))) * 400);
      if (f !== lastFill) { lastFill = f; fill.style.transform = `translateX(${f / 4 - 100}%)`; }
      time(castText(cast.end - srv));
      const ready = cast.interruptible && k !== '';
      keyShown(ready);
      keyed(ready);
      if (ready) { keyText(k); keyFar(far); }
    },
  };
}
