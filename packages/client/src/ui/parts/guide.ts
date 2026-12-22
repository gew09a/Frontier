import type { ActionId } from '../../input/bindings.ts';
import { animate, div, h, keepFocusOut, shownOf } from '../dom.ts';
import { GUIDE, HINTS, nextStep, type GuideView, type StepId } from '../logic/guide.ts';
import type { Part, Ui } from '../ui.ts';

const KEY = 'frontier.guide';
/** From this level on nobody is new any more. */
const GROWN_UP = 4;
const FOE_M = 24, LOOT_M = 14;
/** A step that was done in passing should not flash by, and the next one should not trip over it. */
const CALM_MS = 900;

/** What each character has behind them. One player's second character does not need all of it again. */
function load(): Set<StepId> {
  try { return new Set((JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]).filter((s): s is StepId => (GUIDE as readonly string[]).includes(s))); } catch { return new Set(); }
}
const save = (done: ReadonlySet<StepId>): void => { try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* private window: the hints come again */ } };

/** A note in the corner that says what a new player could do next. */
export function createGuide(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('guide', ui.layers.dock);
  const card = div('guide__card', el);
  card.setAttribute('role', 'status');
  const close = h('button', 'guide__x', card, { type: 'button', tabindex: '-1', 'aria-label': 'No more hints' });
  close.textContent = '×';
  keepFocusOut(close);
  const title = div('guide__h', card), text = div('guide__t', card);
  const shown = shownOf(el);
  shown(false);

  const done = load();
  let size = done.size, step: StepId | null = null, changeAt = 0, look = 0;
  let lastX = NaN, lastZ = NaN;
  const v: GuideView = { walked: 0, log: [], handedIn: 0, kills: 0, foeNear: false, lootNear: false, looted: false, sawMap: false };
  ui.on('xp', (ev) => { if (ev.reason === 'kill') v.kills++; else v.handedIn++; });
  ui.on('loot', () => { v.looted = true; });
  close.addEventListener('click', () => { for (const s of GUIDE) done.add(s); });

  const keys: Readonly<Record<string, () => string[]>> = {
    walk: () => (['forward', 'strafeLeft', 'back', 'strafeRight'] as ActionId[]).map((a) => ui.key(a)),
    interact: () => [ui.key('interact')], targetNext: () => [ui.key('targetNext')],
    slots: () => [ui.key('slot1'), ui.key('slot2')], map: () => ['M'],
  };
  const write = (s: StepId) => {
    title.textContent = HINTS[s].title;
    text.replaceChildren(...HINTS[s].text.split(/(\{\w+\})/).flatMap((part): Node[] => {
      const caps = /^\{(\w+)\}$/.exec(part)?.[1];
      if (!caps) return [document.createTextNode(part)];
      const wrap = document.createElement('span');
      for (const k of keys[caps]!()) div('keycap', wrap, k);
      return [wrap];
    }));
  };

  return {
    update(_dt, now) {
      const me = state.me;
      if (!me || size === GUIDE.length || state.zone !== 'frontier' || me.level >= GROWN_UP) { shown(false); return; }
      if (now < look) return;
      look = now + 200;
      const moved = Math.hypot(me.x - lastX, me.z - lastZ);
      if (moved < 5) v.walked += moved;
      lastX = me.x; lastZ = me.z;
      v.log = state.quests.log;
      v.sawMap ||= ui.windows.isOpen('map');
      v.foeNear = v.lootNear = false;
      for (const e of state.entities.values()) {
        const d = Math.hypot(e.x - me.x, e.z - me.z);
        if (e.lootable && d < LOOT_M) v.lootNear = true;
        else if (e.hostile && e.state !== 'dead' && d < FOE_M) v.foeNear = true;
      }
      const next = nextStep(v, done);
      if (done.size !== size) { size = done.size; save(done); }
      // While talking, dead or reading the map there is something better to look at.
      shown(step !== null && !ui.windows.isOpen('offers') && !ui.windows.isOpen('map') && !ui.windows.isOpen('character') && me.state !== 'dead');
      if (next === step) { changeAt = 0; return; }
      if (changeAt === 0) { changeAt = now + (step === null ? 300 : CALM_MS); return; }
      if (now < changeAt) return;
      changeAt = 0;
      step = next;
      if (!step) { shown(false); return; }
      write(step);
      animate(card, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-24px 0' }, { opacity: 1, translate: '0 0' }], 260);
    },
  };
}
