import { CLASSES, FIRST_TALENT_LEVEL, PEOPLE, trainerOf, type Known } from '@frontier/shared';
import { animate, div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { gainsOf, lessonName, lessonRows, type LessonRow } from '../logic/lessons.ts';
import { describe, myView, overTime } from '../logic/abilityText.ts';
import { pointsLeft } from '../logic/talentView.ts';
import { coinRow } from '../parts/coins.ts';
import type { Part, Ui } from '../ui.ts';
import { ANSWER_MS, type Dialog } from './dialog.ts';

const WON_MS = 2600;

/** My trainer: what I can learn now and what it does, then what comes later. */
export function createTrainerWindow(ui: Ui): Part & Dialog {
  const { state, intents } = ui.g;
  /** `told`: the trainer has just agreed to teach. That happens only when I ask, so it opens the window every time, also after I have closed it at their side. */
  let seen: number | null = null, told = false, dirty = false, chosen = 0, now: LessonRow[] = [];
  /** Asked for, not answered yet. */
  let waiting: { abil: string; until: number } | null = null;
  const win = ui.windows.create({ id: 'trainer', title: 'Trainer', group: 'left', onOpen: () => { dirty = true; chosen = 0; }, onClose: () => { waiting = null; } });
  const by = textOf(div('offers__place', win.body));
  const won = div('won', win.body), wonArt = div('won__art ic', won), wonText = textOf(div('won__t', won));
  won.hidden = true;
  let wonUntil = 0;
  const scroll = div('lessons', win.body);
  const foot = div('wares__foot', win.body);
  div('lessons__purse', foot, 'You have');
  const coins = coinRow(foot);
  // The way to the talents: to spend what is there, or to be made to forget.
  const talents = h('button', 'btn btn--plain lessons__talents', foot, { type: 'button', tabindex: '-1' });
  keepFocusOut(talents);
  talents.addEventListener('click', () => ui.windows.toggle('talents', true));

  const learn = (r: LessonRow) => {
    if (waiting) return;
    if (r.state === 'coins') { ui.g.bus.emit({ e: 'local:notice', text: 'You cannot pay for that yet', kind: 'error' }); return; }
    waiting = { abil: r.lesson.abil, until: performance.now() + ANSWER_MS };
    intents.train(r.lesson.abil);
    draw();
  };

  const card = (r: LessonRow, i: number) => {
    const { lesson: l, def } = r, el = div(`lesson is-${r.state} ${i === chosen ? 'is-chosen' : ''}`, scroll);
    el.dataset.abil = l.abil;
    div('keycap', el, String(i + 1));
    div(`lesson__art ${iconClass('ab', l.abil)}`, el);
    const t = div('lesson__text', el), stats = myView(state);
    const head = div('lesson__name', t, lessonName(l));
    if (l.rank === 1) div('lesson__new', head, 'New');
    if (l.rank === 1) div('lesson__what', t, [describe(def, stats), overTime(def, stats)].filter(Boolean).join(' '));
    else for (const g of gainsOf(l, stats)) {
      const row = div('lesson__gain', t);
      h('span', '', row, { text: g.what });
      h('b', '', row, { text: g.now });
      div(`lesson__to ${iconClass('gl', 'next')}`, row);
      h('b', 'is-up', row, { text: g.then });
    }
    const b = h('button', `btn ${r.state === 'open' ? '' : 'btn--plain'}`, el, { type: 'button', tabindex: '-1', 'aria-label': `Learn ${lessonName(l)}` });
    keepFocusOut(b);
    h('span', '', b, { text: 'Learn' });
    coinRow(b, l.cost);
    b.disabled = waiting !== null;
    b.addEventListener('click', () => { chosen = i; learn(r); });
  };

  const draw = () => {
    const cls = state.classId, self = state.self;
    if (!cls || !self) return;
    const view = lessonRows(cls, self.known, state.me?.level ?? 1, state.inv?.coins ?? 0);
    now = view.now;
    chosen = Math.min(chosen, Math.max(0, now.length - 1));
    coins.set(state.inv?.coins ?? 0);
    const free = pointsLeft(state.me?.level ?? 1, state.build?.talents ?? {});
    talents.hidden = (state.me?.level ?? 1) < FIRST_TALENT_LEVEL;
    talents.textContent = free > 0 ? `Talents: ${free} to spend` : 'Talents';
    talents.classList.toggle('btn--plain', free <= 0);
    scroll.replaceChildren();
    if (now.length === 0) div('lessons__none', scroll, view.later.length ? 'Nothing more for you today. Go and use what you know.' : 'You know everything I can teach you.');
    now.forEach(card);
    if (view.later.length === 0) return;
    div('lessons__h', scroll, 'Later');
    const shelf = div('laters', scroll);
    for (const r of view.later) {
      const el = div('later', shelf);
      div(`later__art ${iconClass('ab', r.lesson.abil)}`, el);
      const t = div('', el);
      div('later__name', t, lessonName(r.lesson));
      div('later__level', t, `Level ${r.lesson.level}`);
      ui.tips.attach(el, (into) => { const stats = { ...myView(state), power: self.stats.power, rank: r.lesson.rank }; div('tip__title', into, lessonName(r.lesson)); div('tip__text', into, describe(r.def, stats)); return true; }, 'right');
    }
  };

  ui.on('learned', (ev) => {
    waiting = null;
    dirty = true;
    if (!win.open) return;
    wonArt.className = `won__art ${iconClass('ab', ev.abil)}`;
    wonText(`${lessonName(ev)} is yours`);
    won.hidden = false;
    wonUntil = performance.now() + WON_MS;
    animate(won, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]
      : [{ opacity: 0, scale: '.9 .4' }, { opacity: 1, scale: '1.02 1.06', offset: 0.06 }, { scale: '1 1', offset: 0.1 }, { opacity: 1, scale: '1 1', offset: 0.88 }, { opacity: 0, scale: '1 1' }], WON_MS, 'linear');
  });
  ui.on('local:trainer', () => { told = true; });
  ui.on('local:inventory', () => { dirty = true; });
  ui.on('level', () => { dirty = true; });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error' && waiting) { waiting = null; dirty = true; } });

  let known: Known | null = null, power = -1;
  return {
    get open() { return win.open; },
    pick(n) { if (n < 1 || n > now.length) return false; chosen = n - 1; draw(); return true; },
    act() { const r = now[chosen]; if (r) learn(r); },
    update(_dt, t) {
      const id = state.trainer;
      if (told || id !== seen) {
        told = false;
        seen = id;
        if (id === null) ui.windows.toggle('trainer', false);
        else if (!win.open) {
          const cls = state.classId ?? 'warrior', name = state.entities.get(id)?.name ?? PEOPLE[trainerOf(cls)].name;
          win.setTitle(name);
          by(`Lessons for a ${CLASSES[cls].name.toLowerCase()}`);
          ui.windows.toggle('trainer', true);
        }
      }
      if (!won.hidden && t > wonUntil) won.hidden = true;
      if (!win.open) return;
      if (waiting && t > waiting.until) { waiting = null; dirty = true; }
      const s = state.self;
      if (s && (s.known !== known || s.stats.power !== power)) { known = s.known; power = s.stats.power; dirty = true; }
      if (dirty) { dirty = false; draw(); }
    },
  };
}
