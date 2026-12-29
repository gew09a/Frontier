import { div, shownOf, textOf } from '../dom.ts';
import { openTools } from '../../game/tools.ts';
import { meantFor, spoilsWords } from '@frontier/shared';
import { hallAtDoor } from '../frontline/halls.ts';
import { promptText } from '../logic/quests.ts';
import { doorOf, goingIn } from '../logic/dungeonDoor.ts';
import type { Part, Ui } from '../ui.ts';
import { createFlightHint } from './flight.ts';

/** Windows that come from pressing F. */
const TALKING = ['offers', 'talk', 'shop', 'trainer', 'bank', 'folk', 'town', 'meet', 'craft', 'depot'] as const;

/** "F  Talk to Elder Maren": says what the interact key would do right now. */
export function createPrompt(ui: Ui): Part {
  const { state } = ui.g, flight = createFlightHint(ui);
  const el = div('prompt', ui.layers.dock);
  const shown = shownOf(el);
  shown(false);
  const key = textOf(div('keycap', el)), words = div('prompt__words', el), text = textOf(div('prompt__text', words)), subEl = div('prompt__sub', words), sub = textOf(subEl), subShown = shownOf(subEl);
  subShown(false);
  return {
    update(dt, now, srv) {
      flight.update(dt, now, srv);
      const e = state.interactId === null ? undefined : state.entities.get(state.interactId);
      // While talking, the conversation has the keys. An open storehouse needs no invitation.
      const on = !!e && !TALKING.some((id) => ui.windows.isOpen(id));
      shown(on);
      if (!on) return;
      key(ui.key('interact'));
      const tool = e.kind === 'enemy' && !e.lootable && !e.hide ? openTools(state.tales).find((t) => (t.goal.enemies as readonly string[]).includes(e.def)) : undefined;
      text(tool ? tool.goal.doing : promptText(e));
      const door = doorOf(e.def);
      subShown(door !== null);
      if (door) sub(`${hallAtDoor(state.halls, door, now) ?? meantFor(door)}\n${spoilsWords(goingIn(state.party, door, e))}`);
    },
  };
}
