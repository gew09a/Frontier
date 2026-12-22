import { NODE_IDS, NODES } from '@frontier/shared';
import { div, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, HALF_VIEW, headingOf, metres, pipOf, type Pip } from '../logic/compass.ts';
import { goalOf } from '../logic/quests.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';

const WIDTH = 430, INNER = 424;
/** Px for a full turn: the strip shows half of one. */
const TURN = INNER * (Math.PI / HALF_VIEW);
/** Pips keep this far from the ends, so the arrow at the edge fits. */
const EDGE = INNER / 2 - 17;
const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
/** Two labels closer than this would print over each other. */
const LABEL_PX = 58;

interface Mark { el: HTMLElement; x: number; place(target: number, heading: number): void; dist(v: string): void; labelled(v: boolean): void; shown(v: boolean): void }

/** A strip of the horizon: where I look, where my quest is, and the way back to the nearest town. */
export function createCompass(ui: Ui, parent: HTMLElement, tracking: Tracking): Part {
  const { state, camera } = ui.g;
  const el = div('compass', parent);
  el.style.width = `${WIDTH}px`;
  const shown = shownOf(el);
  shown(false);
  const face = div('compass__face', el);
  const tape = div('compass__tape', face);
  // Three turns side by side: whatever the heading, both ends of the view are on the tape.
  tape.style.width = `${TURN * 3}px`;
  for (let turn = 0; turn < 3; turn++) {
    for (let i = 0; i < 24; i++) {
      const major = i % 3 === 0;
      const t = div(major ? `compass__at ${i % 6 === 0 ? 'is-main' : ''}` : 'compass__tick', tape, major ? NAMES[i / 3] : undefined);
      t.style.left = `${(turn + i / 24) * TURN}px`;
    }
  }
  div('compass__needle', el);

  const pip: Pip = { at: 0, off: 0 };
  const mark = (cls: string, icon: string): Mark & { icon(v: string): void } => {
    const m = div(`pip ${cls}`, el);
    const art = div('pip__art ic', m);
    const label = div('pip__m', m);
    const show = shownOf(m), side = oneOf(m, 'is-'), text = textOf(label), lab = shownOf(label);
    let last = NaN, now = '';
    show(false);
    const self = {
      el: m, x: 0, shown: show, dist: text, labelled: lab,
      icon(v: string) { if (v !== now) { now = v; art.className = `pip__art ${iconClass('mk', v)}`; } },
      place(target: number, heading: number) {
        pipOf(target, heading, pip);
        self.x = Math.round(pip.at * EDGE);
        side(pip.off < 0 ? 'left' : pip.off > 0 ? 'right' : '');
        if (self.x !== last) { last = self.x; m.style.transform = `translateX(${self.x}px)`; }
      },
    };
    self.icon(icon);
    return self;
  };
  const town = mark('pip--town', 'town'), goal = mark('pip--goal', 'goal');
  let lastTape = NaN, nextSlow = 0;
  let townX = 0, townZ = 0, hasTown = false;

  const findTown = (x: number, z: number) => {
    let best = Infinity;
    hasTown = false;
    for (const id of NODE_IDS) {
      const n = state.world!.nodes.get(id);
      if (!n || n.owner !== 'player' || n.tier < 1 || n.ruined) continue;
      const d = Math.hypot(NODES[id].x - x, NODES[id].z - z);
      if (d < best) { best = d; townX = NODES[id].x; townZ = NODES[id].z; hasTown = d > NODES[id].radius; }
    }
    if (hasTown) town.dist(metres(best));
  };

  return {
    update(_dt, now) {
      const me = state.me;
      shown(!!state.world && !!me);
      if (!state.world || !me) return;
      const heading = headingOf(camera.matrixWorld.elements);
      const x = Math.round((INNER / 2 - TURN * (1 + heading / (Math.PI * 2))) * 2) / 2;
      if (x !== lastTape) { lastTape = x; tape.style.transform = `translateX(${x}px)`; }

      const slow = now >= nextSlow;
      if (slow) { nextSlow = now + 200; findTown(me.x, me.z); }
      const q = tracking.quest, g = q ? goalOf(q) : null;
      const away = g ? Math.hypot(g.x - me.x, g.z - me.z) : 0;
      const goalOn = g !== null && away > g.r;
      goal.shown(goalOn);
      town.shown(hasTown);
      if (goalOn) {
        goal.icon(q!.status === 'ready' ? 'ready' : 'goal');
        goal.place(bearing(g.x - me.x, g.z - me.z), heading);
        if (slow) goal.dist(metres(away));
      }
      if (hasTown) town.place(bearing(townX - me.x, townZ - me.z), heading);
      town.labelled(!goalOn || Math.abs(goal.x - town.x) > LABEL_PX);
    },
  };
}
