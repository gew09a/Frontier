import { GOOD_COOLDOWN, isSteed, type GoodDef, type GoodKind } from '@frontier/shared';
import { useRefusal } from '../logic/goods.ts';
import type { Ui } from '../ui.ts';

/** Food and draughts, from the bag or from the bar. Says at once why something cannot be had now; the server has the last word. */
export interface Eating {
  /** True when it was asked for. */
  use(def: GoodDef): boolean;
  /** Ms until the next one of this kind. */
  wait(kind: GoodKind): number;
}

export function createEating(ui: Ui): Eating {
  const { state, intents } = ui.g;
  const wait = (kind: GoodKind): number => {
    if (kind === 'camp' || kind === 'junk' || kind === 'horse' || kind === 'material' || kind === 'recipe' || kind === 'rare') return 0;
    const { key } = GOOD_COOLDOWN[kind];
    return Math.max(0, Math.max(state.cooldownEnd(key), state.self?.cds[key] ?? 0) - state.serverNow());
  };
  return {
    wait,
    use(def) {
      const me = state.me, self = state.self;
      if (!me || !self || me.state === 'dead') return false;
      const why = useRefusal(def, { level: me.level, combat: self.combat, hurt: me.hp < me.maxHp, wait: wait(def.kind), riding: isSteed(me.mount) });
      if (why) { ui.g.bus.emit({ e: 'local:notice', text: why, kind: 'error' }); return false; }
      intents.useGood(def.id);
      return true;
    },
  };
}
