import { AT_HOME, CARRY_SPEED, siteName } from '@frontier/shared';
import { animate, div, flagOf, h, keepFocusOut, oneOf, shownOf, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bearing, headingOf, metres } from '../logic/compass.ts';
import { objective, progressText } from '../logic/quests.ts';
import { points, pushOf } from '../logic/siege.ts';
import { forHowMany } from '@frontier/shared/frontline';
import { isOnTheWay, shortName, makeHint, waitsForWord } from '../logic/tales.ts';
import { shareOut, shorten, taleLines, type TrackLine } from '../logic/trackerLines.ts';
import { matesLeft } from '../logic/mates.ts';
import { manyWith, sameAim } from '../logic/seek.ts';
import { MOST_TRACKED } from '../logic/tracked.ts';
import { countryOfTask, type Task, type Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import type { Past } from '../frontline/avoid.ts';

/** One goal of a quest: a box that gets a tick, what there is to do, and how far one is with it. */
interface Line { el: HTMLElement; shown: Writer<boolean>; look: Writer<string>; text: Writer<string>; count: Writer<string>; more: Writer<string>; at: Writer<boolean> }
interface Row {
  el: HTMLButtonElement; id: string; shown: Writer<boolean>; followed: Writer<boolean>; ready: Writer<boolean>; siege: Writer<boolean>; here: Writer<boolean>; away: Writer<boolean>;
  arrow: HTMLElement; turn: number;
  name: Writer<string>; what: Writer<string>; far: Writer<string>;
  goals: HTMLElement; lines: Line[]; /** What there is to do for it, and how many lines of that stand there now. */ all: readonly TrackLine[]; drawn: number; done: number;
  /** The task these words were written for. A changed one is a new object. */
  of: Task | null; mine: boolean; carrying: string | null; /** The stone it goes on from, if it goes by stone. */ by: string; /** Which of its goals the words are about. */ at: number | undefined; /** Friends who are not through with it yet. */ mates: string; /** What of theirs lies on the way there, in words. */ past: string;
}

/** Opens the log of everything (ui/keys.ts). */
const LOG_KEY = 'L';
/** Px: the name of a quest and the space below it, a goal, the frame round the followed one with its last line; and what hangs below all of them, the news. */
const NAME_PX = 30, GOAL_PX = 17, CARD_PX = 48, MORE_PX = 24, KEEP_PX = 224;
/** What the arrow leads past or through: he is told before he stands in front of it. */
const PAST: Readonly<Record<Past, string>> = { between: 'Pass between the Vhar posts', watch: 'Two Vhar guard the way', post: 'A Vhar post is in the way', camp: 'A Vhar camp is in the way' };
/** Between the tracker and the column of buttons in the corner. On a small screen the lines stand beside it, and not under it. */
const MENU_GAP_PX = 8;

/** What I am doing, all of it, how far along, and which way: each quest by its name, and below it in smaller letters whatever there is to do for it. The one the arrow follows stands on a card. */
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
    const name = textOf(div('quest__name', head)), far2 = textOf(div('quest__far', head));
    const goals = div('quest__goals', t);
    const foot = div('quest__foot', t), far = textOf(div('quest__far', foot)), what = textOf(div('quest__what', foot));
    const row: Row = {
      el, id: '', shown: shownOf(el), followed: flagOf(el, 'is-followed'), ready: flagOf(el, 'is-ready'), siege: flagOf(el, 'is-siege'), here: flagOf(el, 'is-here'), away: flagOf(el, 'is-away'),
      arrow, turn: NaN, name, what, far: (v) => { far(v); far2(v); }, goals, lines: [], all: [], drawn: 0, done: -1, of: null, mine: false, carrying: null, by: '', at: undefined, mates: '', past: '',
    };
    el.addEventListener('click', () => { if (row.id) tracking.follow(row.id); });
    return row;
  });
  const more = div('quests__more', list), moreText = textOf(more), moreShown = shownOf(more);
  moreShown(false);

  const lineOf = (r: Row, i: number): Line => r.lines[i] ??= ((): Line => { const el = div('goal', r.goals); div('goal__box', el); return { el, shown: shownOf(el), look: oneOf(el, 'is-'), text: textOf(div('goal__text', el)), more: textOf(div('goal__more', el)), count: textOf(div('goal__count', el)), at: flagOf(el, 'is-at') }; })();
  /** So many lines of it: whatever does not fit is told at the end of the last. */
  const draw = (r: Row, n: number) => {
    const { lines, more } = shorten(r.all, n); r.drawn = n;
    for (const [i, l] of lines.entries()) { const q = lineOf(r, i); q.shown(true); q.look(l.state); q.text(l.text); q.count(l.count); q.at(l.at && r.mine); q.more(more && i === lines.length - 1 ? `+${more} more` : ''); }
    for (let i = lines.length; i < r.lines.length; i++) r.lines[i]!.shown(false);
  };

  const write = (r: Row, task: Task, mine: boolean, fresh: boolean) => {
    r.name(mine ? task.name : shortName(task.name));
    if (task.kind === 'quest') {
      const { q } = task, { carrying } = state.quests, nodes = state.world?.nodes, war = pushOf(q.def);
      r.what(war && mine ? `Up to ${points(war)} in the siege` : '');
      r.all = [{ text: objective(q, carrying, nodes), count: task.ready ? '' : progressText(q), state: task.ready ? 'back' : 'open', at: true, have: q.progress }];
      r.siege(!!q.def.siegeId);
    } else {
      const { t, d } = task, scene = state.scenes.get(t.id), hint = makeHint(t, d, state.classId ?? 'warrior', state.inv, r.at);
      const g = r.at === undefined ? undefined : d.goals[r.at], puton = g?.t === 'war' && g.act === 'wear' && !task.ready ? `Open your bag (${ui.key('bag')}) and click it` : '';
      const word = scene ? null : waitsForWord(t, d), size = d.front ? forHowMany(d.group) : null, many = size && manyWith(size, sameAim(d, state.seekers, (id) => id === state.me?.id || (state.party?.members.some((m) => m.id === id) ?? false)));
      // What is good to know about it just now, one thing at a time: the goals themselves stand above.
      r.what(r.mates ? r.mates : scene ? scene.text : word ? `Tell ${word} when you are ready` : r.by ? `By waystone to ${r.by}` : r.past ? r.past : puton || hint ? puton || hint : many && !task.ready ? many : '');
      r.all = taleLines(t, d, state.classId ?? 'warrior', r.at);
      r.siege(false);
    }
    const done = r.all.reduce((n, l) => n + l.have + (l.state === 'done' ? 1 : 0), 0);
    if (!fresh && r.done >= 0 && done > r.done && !ui.calm) animate(r.el, [{ filter: 'brightness(1.7)' }, { filter: 'none' }], 420);
    r.done = done; r.drawn = -1;
  };
  /** As high as a quest is with so many lines; the one on the card as it stands there, as soon as it does. */
  let card = 0, cardOf: Task | null = null;
  const high = (lines: number, whole: boolean): number => (whole ? (card || CARD_PX + NAME_PX + lines * GOAL_PX) : NAME_PX + lines * GOAL_PX);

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

  let next = 0, measure = 0, room = 300, share: readonly number[] = [];
  return {
    update(_dt, now) {
      const me = state.me, { carrying } = state.quests, { followed } = tracking;
      loadShown(carrying !== null && state.zone === 'frontier');
      if (!me) return;
      const slow = now >= next;
      choose();
      if (followed !== cardOf) { cardOf = followed; card = measure = 0; }
      // As much as fits between the map in the corner and the news below it. The followed one is always among them, and always whole.
      if (slow) next = now + 200;
      // Asking where it stands makes the browser lay out the page there and then: not five times a second.
      if (now >= measure) {
        measure = now + 1500; room = Math.max(120, ui.h - parent.offsetTop - KEEP_PX); card = rows.find((r) => r.mine && r.id)?.el.offsetHeight ?? 0;
        const top = menuTop(), low = parent.offsetTop + (card || CARD_PX + NAME_PX); aside(low > top); beside(parent.offsetTop + list.offsetHeight > top);
      }
      const heading = headingOf(camera.matrixWorld.elements), most = Math.max(1, share.length || rows.length);
      let n = 0, left = tasks.length;
      for (let i = 0; i < tasks.length && n < rows.length; i++) {
        const task = tasks[i]!, mine = task === followed;
        if (!mine && n >= most - (followed && tasks.indexOf(followed) > i ? 1 : 0)) continue;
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
      for (let i = 0; i < elsewhere.length && n < rows.length && n < most; i++) {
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
      for (let i = n; i < rows.length; i++) { const r = rows[i]!; if (!r.id) break; r.shown(false); r.id = ''; r.of = null; r.mine = false; r.done = r.drawn = -1; }
      if (slow) {
        // The list as it would be with everything in it, those that have no row just now as well: so they come back as soon as there is room.
        const all = [...rows.slice(0, n).map((r) => ({ lines: r.all.length, whole: r.mine })), ...Array.from({ length: Math.min(left, rows.length - n) }, () => ({ lines: 1, whole: false }))];
        share = shareOut(all, room - (left + down > 0 || all.length > n ? MORE_PX : 0), high);
      }
      for (let i = 0; i < n; i++) { const r = rows[i]!, k = r.mine ? r.all.length : Math.min(r.all.length, share[i] ?? 0); if (k !== r.drawn) draw(r, k); }
      if (!slow) return;
      const more = left + down;
      moreText(more > 0 ? `${more} more in the log (${LOG_KEY})` : '');
      moreShown(more > 0);
    },
  };
}
