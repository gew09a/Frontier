import type { ClientEntity } from '../../contracts.ts';
import { div, shownOf, textOf } from '../dom.ts';
import { edgeDistance } from '../logic/slot.ts';
import type { Part, Ui } from '../ui.ts';

/** Same reach as the F key. */
const REACH = 4.5;

/** "F  Loot Cinder Cultist": says what the interact key would do right now. */
export function createPrompt(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('prompt', ui.layers.dock);
  const shown = shownOf(el);
  shown(false);
  const key = textOf(div('keycap', el)), text = textOf(div('prompt__text', el));
  let next = 0;
  return {
    update(_dt, now) {
      if (now < next) return;
      next = now + 120;
      const me = state.me;
      let best: ClientEntity | null = null, bestD = REACH;
      if (me && me.state !== 'dead') {
        for (const e of state.entities.values()) {
          if (e.isSelf || !(e.lootable || e.kind === 'npc' || e.kind === 'object')) continue;
          const d = edgeDistance(me, e) - (e.lootable ? 2 : 0);
          if (d < bestD) { best = e; bestD = d; }
        }
      }
      shown(best !== null);
      if (!best) return;
      key(ui.key('interact'));
      text(best.lootable ? `Loot ${best.name}` : best.kind === 'npc' ? `Talk to ${best.name}` : best.name);
    },
  };
}
