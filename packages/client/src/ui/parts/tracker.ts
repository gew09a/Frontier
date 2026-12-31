import { AT_HOME, CARRY_SPEED, siteName } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, shownOf, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, headingOf, metres } from '../logic/compass.ts';
import { goalCount, objective, progressText } from '../logic/quests.ts';
import { points, pushOf } from '../logic/siege.ts';
import { forHowMany } from '@frontier/shared/frontline';
import { countText, isOnTheWay, openLine, shortName, makeHint, taleTask, waitsForWord } from '../logic/tales.ts';
import { matesLeft } from '../logic/mates.ts';
import { manyWith, sameAim } from '../logic/seek.ts';
import { MOST_TRACKED } from '../logic/tracked.ts';
import { countryOfTask, type Task, type Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import type { Past } from '../frontline/avoid.ts';

interface Row {
  el: HTMLButtonElement; id: string; shown: Writer<boolean>; followed: Writer<boolean>; ready: Writer<boolean>; siege: Writer<boolean>; long: Writer<boolean>; here: Writer<boolean>; away: Writer<boolean>;
  arrow: HTMLElement; turn: number;
  name: Writer<string>; what: Writer<string>; count: Writer<string>; far: Writer<string>;
  steps: HTMLElement; made: number; done: number;
  /** The task these words were written for. A changed one is a new object. */
  of: Task | null; mine: boolean; carrying: string | null; /** The stone it goes on from, if it goes by stone. */ by: string; /** Which of its goals the words are about. */ at: number | undefined; /** Friends who are not through with it yet. */ mates: string; /** What of theirs lies on the way there, in words. */ past: string;
}

/** Opens the log of everything (ui/keys.ts). */
const LOG_KEY = 'L';
/** One box per step up to here. More of them would be too small to count, and become one bar. */
const BOXES = 8;
/** A line in the list, the card of the followed one, and what hangs below: the news and the buttons in the corner. */
const LINE_PX = 38, CARD_PX = 96, KEEP_PX = 224;
/** So many letters have no room beside the buttons at full size. */
const LONG = 22;
/** What the arrow leads past or through: he is told before he stands in front of it. */
const PAST: Readonly<Record<Past, string>> = { between: 'Pass between the Vhar posts', watch: 'Two Vhar guard the way', post: 'A Vhar post is in the way', camp: 'A Vhar camp is in the way' };
/** Between the tracker and the column of buttons in the corner. On a small screen the lines stand beside it, and not under it. */
const MENU_GAP_PX = 8;

/** What I am doing, how far along, and which way. The followed task in full, the others in a line each. */
export function createTracker(ui: Ui, parent: HTMLElement, tracking: Tracking): Part {
  const { state, camera } = ui.g;
  const load = div('load', parent);
  div(`load__art ${iconClass('mk', 'crate')}`, load);
  const loadText = div('load__text', load);
  div('load__name', loadText, 'Carrying a crate');
  div('load__sub', loadText, `You walk ${Math.round((1 - CARRY_SPEED) * 100)}% slower. Dying drops it.`);
  const loadShown = shownOf(load);
  loadShown(false);

  const list = div('quests', parent), beside = flagOf(list, 'is-beside'), aside = flagOf(list, 'is-aside');
  /** Where the column of buttons begins: out on the continent there are more of them. */
  const menuTop = (): number => { const m = parent.closest('.hud')?.querySelector<HTMLElement>('.menu'); return m ? m.offsetTop - MENU_GAP_PX : Infinity; };
  const rows: Row[] = Array.from({ length: MOST_TRACKED + 1 }, () => {
    const el = h('button', 'quest', list, { type: 'button', tabindex: '-1' });
    el.hidden = true;
    keepFocusOut(el);
    const dial = div('quest__dial', el);
    const arrow = div(`quest__arrow ${iconClass('mk', 'way')}`, dial);
    div(`quest__here ${iconClass('mk', 'goal')}`, dial);
    div(`quest__seal ${iconClass('mk', 'seal')}`, el);
    const t = div('quest__text', el);
    const head = div('quest__head', t);
    const name = textOf(div('quest__name', head)), count = textOf(div('quest__count', head));
    const what = textOf(div('quest__what', t));
    const foot = div('quest__foot', t);
    const steps = div('quest__steps', foot), count2 = textOf(div('quest__count quest__count--foot', foot)), far = textOf(div('quest__far', foot));
    const row: Row = {
      el, id: '', shown: shownOf(el), followed: flagOf(el, 'is-followed'), ready: flagOf(el, 'is-ready'), siege: flagOf(el, 'is-siege'), long: flagOf(el, 'is-long'), here: flagOf(el, 'is-here'), away: flagOf(el, 'is-away'),
      arrow, turn: NaN, name, what, count: (v) => { count(v); count2(v); }, far, steps, made: 0, done: -1, of: null, mine: false, carrying: null, by: '', at: undefined, mates: '', past: '',
    };
    el.addEventListener('click', () => { if (row.id) tracking.follow(row.id); });
    return row;
  });
  const more = div('quests__more', list), moreText = textOf(more), moreShown = shownOf(more);
  moreShown(false);

  /** How far it is along: boxes for a few steps, one bar for many. */
  const steps = (r: Row, total: number, done: number, fresh: boolean) => {
    if (total !== r.made) {
      r.made = total;
      r.steps.classList.toggle('is-bar', total > BOXES);
      r.steps.replaceChildren(...Array.from({ length: total > BOXES ? 1 : total }, () => div('')));
      r.done = -1;
    }
    if (!fresh && done === r.done) return;
    if (!fresh && r.done >= 0 && done > r.done && !ui.calm) animate(r.el, [{ filter: 'brightness(1.7)' }, { filter: 'none' }], 420);
    r.done = done;
    if (total > BOXES) r.steps.style.setProperty('--f', String(done / total));
    else for (let k = 0; k < total; k++) r.steps.children[k]!.classList.toggle('is-done', k < done);
  };

  const write = (r: Row, task: Task, mine: boolean, fresh: boolean) => {
    const name = mine ? task.name : shortName(task.name);
    r.name(name); r.long(!mine && name.length >= LONG);
    if (task.kind === 'quest') {
      const { q } = task, { carrying } = state.quests, nodes = state.world?.nodes, war = pushOf(q.def), total = goalCount(q.def) > 1 ? goalCount(q.def) : 0;
      r.what(war && mine ? `${objective(q, carrying, nodes)}. Up to ${points(war)} in the siege.` : objective(q, carrying, nodes));
      r.count(task.ready ? 'Done' : progressText(q));
      steps(r, total, task.ready ? total : Math.min(q.progress, total), fresh);
      r.siege(!!q.def.siegeId);
    } else {
      const { t, d } = task, line = openLine(t, d, r.at), total = !task.ready && line.of > 1 ? line.of : 0;
      const scene = state.scenes.get(t.id), what = taleTask(t, d, state.classId ?? 'warrior', r.at), hint = makeHint(t, d, state.classId ?? 'warrior', state.inv, r.at);
      const word = scene ? null : waitsForWord(t, d), size = d.front ? forHowMany(d.group) : null, many = size && manyWith(size, sameAim(d, state.seekers, (id) => id === state.me?.id || (state.party?.members.some((m) => m.id === id) ?? false)));
      r.what(r.mates ? `${r.mates}. ${what}` : scene ? `${what}. ${scene.text}` : word ? `${what}. Tell ${word} when you are ready` : r.by ? `${what}. By waystone to ${r.by}` : r.past ? `${what}. ${r.past}` : hint ? `${what}. ${hint}` : many && !task.ready ? `${many}: ${what[0]!.toLowerCase()}${what.slice(1)}` : what);
      r.count(task.ready ? (isOnTheWay(d) ? '' : 'Done') : countText(line));
      steps(r, total, line.have, fresh);
      r.siege(false);
    }
  };

  /** What stands here: whatever is pinned, told apart by whether it can be done in this country. Built again only when one of the lists is a new one. */
  let tasks: readonly Task[] = [], elsewhere: readonly Task[] = [], ofTasks: readonly Task[] | null = null, ofElse: readonly Task[] | null = null, ofPins: readonly string[] | null = null, down = 0;
  const choose = () => {
    if (tracking.tasks === ofTasks && tracking.elsewhere === ofElse && tracking.pinned === ofPins) return;
    ofTasks = tracking.tasks; ofElse = tracking.elsewhere; ofPins = tracking.pinned;
    tasks = ofTasks.filter((t) => ofPins!.includes(t.id));
    elsewhere = ofElse.filter((t) => ofPins!.includes(t.id));
    down = ofTasks.length + ofElse.length - tasks.length - elsewhere.length;
  };
  ui.on('local:seekers', () => { for (const r of rows) r.of = null; });
  ui.on('local:scene', (ev) => { for (const r of rows) if (r.id === ev.tale) r.of = null; });

  let next = 0, measure = 0, fits = 2;
  return {
    update(_dt, now) {
      const me = state.me, { carrying } = state.quests, { followed } = tracking;
      loadShown(carrying !== null && state.zone === 'frontier');
      if (!me) return;
      const slow = now >= next;
      choose();
      // As many as fit between the map in the corner and the news below it. The followed one is always among them.
      if (slow) next = now + 200;
      // Asking where it stands makes the browser lay out the page there and then: not five times a second.
      if (now >= measure) { measure = now + 1500; fits = Math.max(2, Math.floor((ui.h - parent.offsetTop - KEEP_PX - CARD_PX) / LINE_PX) + 1); const top = menuTop(), low = parent.offsetTop + CARD_PX; aside(low > top); beside(low + fits * LINE_PX > top); }
      const heading = headingOf(camera.matrixWorld.elements);
      let n = 0, left = tasks.length;
      for (let i = 0; i < tasks.length && n < rows.length; i++) {
        const task = tasks[i]!, mine = task === followed;
        if (!mine && n >= fits - (followed && tasks.indexOf(followed) > i ? 1 : 0)) continue;
        const r = rows[n++]!;
        left--;
        r.shown(true);
        r.away(false);
        const fresh = r.id !== task.id, was = r.by, at = r.at, mates = r.mates, past = r.past;
        if (slow || fresh) { const s = tracking.by(task); r.by = s ? siteName(s) : ''; r.at = tracking.at(task); r.mates = task.ready && task.kind === 'tale' && state.party ? matesLeft(task.d, state.mateTales, state.party.members) : ''; const q = mine ? tracking.past(task) : null; r.past = q ? PAST[q] : ''; }
        if (fresh || r.past !== past || r.at !== at || r.mates !== mates || r.of !== task || r.mine !== mine || r.by !== was || r.carrying !== carrying || slow && task.kind === 'quest') {
          r.id = task.id; r.of = task; r.mine = mine; r.carrying = carrying;
          r.followed(mine);
          r.ready(task.ready && !(task.kind === 'tale' && isOnTheWay(task.d)));
          write(r, task, mine, fresh || r.at !== at);
        }
        const g = tracking.aim(task), here = Math.hypot(g.x - me.x, g.z - me.z) <= g.r, lead = here ? null : tracking.lead(task);
        r.here(here);
        if (slow || fresh) r.far(here ? r.by ? 'Use the waystone' : (g.r < 20 && !task.ready && (task.kind === 'tale' || task.q.def.objective.t === 'kill') ? 'Right here' : 'You are here') : metres(lead!.away));
        // Two-degree steps: finer than anyone can see on a 22 px arrow.
        const deg = lead ? Math.round(((bearing(lead.x - me.x, lead.z - me.z) - heading) * 90) / Math.PI) * 2 : r.turn;
        if (lead && deg !== r.turn) { r.turn = deg; r.arrow.style.rotate = `${deg}deg`; }
      }
      // What waits in the other country comes last: its name and how far it is along, but no way to it.
      left += elsewhere.length;
      for (let i = 0; i < elsewhere.length && n < rows.length && n < fits; i++) {
        const task = elsewhere[i]!, r = rows[n++]!;
        left--;
        r.shown(true);
        r.away(true);
        r.here(false);
        // The second world is one land under one's feet: what has no place there can be done wherever one likes.
        r.far(AT_HOME ? `In ${countryOfTask(task)}` : 'Anywhere');
        if (r.of === task && !r.mine) continue;
        const fresh = r.id !== task.id;
        r.id = task.id; r.of = task; r.mine = false; r.carrying = carrying; r.by = r.mates = r.past = ''; r.at = undefined;
        r.followed(false);
        r.ready(task.ready && !(task.kind === 'tale' && isOnTheWay(task.d)));
        write(r, task, false, fresh);
      }
      for (; n < rows.length; n++) { const r = rows[n]!; if (!r.id) break; r.shown(false); r.id = ''; r.of = null; r.done = -1; }
      if (!slow) return;
      const more = left + down;
      moreText(more > 0 ? `${more} more in the log (${LOG_KEY})` : '');
      moreShown(more > 0);
    },
  };
}
