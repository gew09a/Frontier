import { NODE_IDS, NODES, PLACES, PLACE_IDS, TOWN, regionAt } from '@frontier/shared';
import { div, oneOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, HALF_VIEW, headingOf, metres, pipOf, type Pip } from '../logic/compass.ts';
import { isRunning } from '../logic/siege.ts';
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

const HUBS = PLACE_IDS.filter((id) => PLACES[id].hub && PLACES[id].zone === 'continent');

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
  const boss = mark('pip--boss', 'boss');
  let lastTape = NaN, nextSlow = 0;
  let townX = 0, townZ = 0, hasTown = false;

  const findTown = (x: number, z: number) => {
    let best = Infinity;
    hasTown = false;
    // On the continent: the nearest one of this country, whatever its people call it.
    if (state.zone === 'continent') {
      const here = regionAt(x, z);
      for (const id of HUBS) { const p = PLACES[id]; if (p.region !== here) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; townX = p.x; townZ = p.z; hasTown = d > p.r; } }
      // And the ones people have made, where one can sleep and wake up.
      for (const t of state.towns.all.values()) { if (t.stage < 3) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < best) { best = d; townX = t.x; townZ = t.z; hasTown = state.town !== t.id; } }
    } else if (!state.world) { best = Math.hypot(TOWN.x - x, TOWN.z - z); townX = TOWN.x; townZ = TOWN.z; hasTown = best > TOWN.wall; }
    else for (const id of NODE_IDS) {
      const n = state.world.nodes.get(id);
      if (!n || n.owner !== 'player' || n.tier < 1 || n.ruined) continue;
      const d = Math.hypot(NODES[id].x - x, NODES[id].z - z);
      if (d < best) { best = d; townX = NODES[id].x; townZ = NODES[id].z; hasTown = d > NODES[id].radius; }
    }
    if (hasTown) town.dist(metres(best));
  };

  /** The world boss, wherever I am. Up close there is no missing him. */
  const bossOf = () => {
    for (const s of state.sieges) if (s.boss?.alive && isRunning(s) && Math.hypot(s.boss.x - state.me!.x, s.boss.z - state.me!.z) > 40) return s.boss;
    return null;
  };

  return {
    update(_dt, now) {
      const me = state.me;
      const on = !!me && (!!state.world || state.zone === 'briarvale' || state.zone === 'continent');
      shown(on);
      if (!on) return;
      const heading = headingOf(camera.matrixWorld.elements);
      const x = Math.round((INNER / 2 - TURN * (1 + heading / (Math.PI * 2))) * 2) / 2;
      if (x !== lastTape) { lastTape = x; tape.style.transform = `translateX(${x}px)`; }

      const slow = now >= nextSlow;
      if (slow) { nextSlow = now + 200; findTown(me.x, me.z); }
      const task = tracking.followed, g = task ? tracking.aim(task) : null;
      const away = g ? Math.hypot(g.x - me.x, g.z - me.z) : 0;
      const goalOn = g !== null && away > g.r, lead = goalOn ? tracking.lead(task!) : null;
      goal.shown(goalOn);
      town.shown(hasTown);
      if (goalOn) {
        goal.icon(task!.ready ? 'ready' : 'goal');
        goal.place(bearing(lead!.x - me.x, lead!.z - me.z), heading);
        if (slow) goal.dist(metres(lead!.away));
      }
      if (hasTown) town.place(bearing(townX - me.x, townZ - me.z), heading);
      const b = bossOf();
      boss.shown(b !== null);
      if (b) {
        boss.place(bearing(b.x - me.x, b.z - me.z), heading);
        if (slow) boss.dist(metres(Math.hypot(b.x - me.x, b.z - me.z)));
      }
      const clear = (a: Mark, on: boolean, c: Mark) => !on || Math.abs(a.x - c.x) > LABEL_PX;
      goal.labelled(clear(boss, b !== null, goal));
      town.labelled(clear(goal, goalOn, town) && clear(boss, b !== null, town));
    },
  };
}
