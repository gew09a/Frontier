import { AURAS, REGIONS, type NodeId } from '@frontier/shared';
import { div, h, animate } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { lessonName } from '../logic/lessons.ts';
import { questNews, rewards, objective, progressText, task, type Log, type QuestNews } from '../logic/quests.ts';
import { isDayDone } from '../logic/siege.ts';
import { countText, isErrand, rewardWords, taleNews, taleTask, type TaleLog } from '../logic/tales.ts';
import { isNear, lineUp, nameOf, newsOf, type Nodes } from '../logic/world.ts';
import type { Calendar } from '../calendar.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import type { Announcer } from './announce.ts';
import { growthNews, stageIcon } from '../logic/towns.ts';
import { createSiegeNews } from './siegeNews.ts';
import type { Toaster } from './toaster.ts';

export interface Moment {
  node: NodeId | null; tone: 'good' | 'bad' | 'quest' | 'still'; icon: string; title: string; text: string;
  /** 'heavy' stays longer; 'end' is a whole panel: how a week of war came out. */
  weight?: 'heavy' | 'end' | undefined;
  /** What came of it, one per line; my own part in it; and what I need not worry about. */
  lines?: string[]; mine?: string; calm?: string;
}

const SHOW_MS = 5200, FIGHT_MS = 3000, HEAVY_MS = 7000, END_MS = 13_000, END_FIGHT_MS = 9000;
/** News of a place under siege waits this long: the siege may have more to say about it. */
const HOLD_MS = 1300;
const QUEUE = 3;
/** News from afar gives way to news from here, once it could be read. */
const GLANCE_MS = 1800;
/** The log I had when I logged in arrives within this time and is not news. */
const BASELINE_MS = 3000;
const CRIER_MS = 400;

/** News of the war and of my own quests: a cloth banner for the big ones, toasts for the steps between. */
export function createMoments(ui: Ui, column: HTMLElement, toaster: Toaster, announcer: Announcer, tracking: Tracking, calendar: Calendar, bossShown: () => boolean): Part & { /** The outcome of a siege fills the top. */ readonly ending: boolean } {
  const { state } = ui.g;
  const el = div('moment', column);
  el.hidden = true;
  el.setAttribute('role', 'status');
  const queue: Moment[] = [];
  const here = () => state.currentNode;
  let until = 0, since = 0, current: Moment | null = null;

  const show = (m: Moment, now: number) => {
    const fight = !!state.self?.combat, end = m.weight === 'end';
    // With the boss before me, a big cloth would hide the very thing it announces.
    const small = !end && (bossShown() || fight && !m.weight);
    const ms = end ? (fight ? END_FIGHT_MS : END_MS) : small ? FIGHT_MS : m.weight === 'heavy' ? HEAVY_MS : SHOW_MS;
    el.replaceChildren();
    el.className = `moment is-${m.tone}${end ? ' is-end' : small ? ' is-small' : ''}`;
    div(`moment__art ${m.icon}`, el);
    const t = div('moment__text', el);
    h('div', 'moment__title', t, { text: m.title });
    div('moment__sub', t, m.text);
    for (const l of m.lines ?? []) div('moment__line', t, l);
    if (m.mine) div('moment__mine', t, m.mine);
    if (m.calm) div('moment__calm', t, m.calm);
    el.hidden = false;
    until = now + ms;
    since = now;
    current = m;
    animate(el, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }]
      : [{ opacity: 0, scale: '.3 1' }, { opacity: 1, scale: '1.03 1', offset: 0.05 }, { scale: '1 1', offset: 0.075 }, { opacity: 1, scale: '1 1', offset: 0.93 }, { opacity: 0, scale: '1 1' }], ms, 'linear');
  };
  const push = (m: Moment) => lineUp(queue, m, here(), QUEUE);

  ui.on('local:scene', (ev) => { if (ev.end) push({ node: null, tone: ev.end.how === 'good' ? 'good' : 'still', icon: iconClass('mk', 'done'), title: ev.end.title, text: ev.text ?? '', weight: 'heavy' }); });

  // ── The war ──
  const sieges = createSiegeNews(ui, push, announcer, calendar);
  const held: { m: Moment; id: NodeId; at: number }[] = [];
  let nodes: Nodes | null = state.world?.nodes ?? null;
  const told: { name: string; at: number }[] = [];
  ui.on('local:world', (ev) => {
    const before = nodes, now = state.world?.nodes ?? null;
    nodes = now;
    if (!before || !now) return;
    for (const id of ev.changed) {
      const a = before.get(id), b = now.get(id);
      const news = a && b ? newsOf(a, b, now) : null;
      if (!news) continue;
      const m: Moment = { node: id, tone: news.tone, icon: iconClass('nd', news.icon), title: news.title, text: news.text };
      if (sieges.involves(id)) held.push({ m, id, at: performance.now() }); else push(m);
      told.push({ name: nameOf(id), at: performance.now() });
      if (told.length > 9) told.shift();
    }
  });
  // The town crier shouts about the same things. What he alone knows ("the commander has fallen!")
  // still has to be seen; give the map a moment to say it first.
  const cries: { text: string; at: number }[] = [];
  ui.on('local:notice', (ev) => { if (ev.kind === 'zone' && state.world) cries.push({ text: ev.text, at: performance.now() }); });

  // ── Settlements ──
  ui.on('local:towns', (ev) => {
    const me = state.me, { all } = state.towns;
    if (!me || state.zone !== 'continent') return;
    for (const c of ev.changes) {
      const t = all.get(c.id);
      if (!t || c.to === c.from || (c.from === null && c.to < 1)) continue;
      const up = c.to > (c.from ?? 0), mine = t.steward === me.name || t.founder === me.name, near = Math.hypot(t.x - me.x, t.z - me.z) < 900;
      const n = growthNews(t, up);
      if (near || mine) push({ node: null, tone: up ? 'good' : 'bad', icon: iconClass('nd', stageIcon(c.to)), title: n.title, text: n.text, weight: c.to >= 5 ? 'heavy' : undefined });
      else if (c.to >= 3) toaster.show((el) => { div(`toast__art ${iconClass('nd', stageIcon(c.to))}`, el); const x = div('toast__text', el); div('toast__name', x, n.title); div('toast__sub', x, REGIONS[t.region].name); }, `town:${t.id}`);
    }
  });

  // ── My quests ──
  const start = performance.now();
  let log: Log = state.quests, first = true;
  const toast = (key: string, icon: string, title: string, sub: string, cls = '') => toaster.show((t) => {
    if (cls) t.classList.add(cls);
    div(`toast__art ${iconClass('mk', icon)}`, t);
    const text = div('toast__text', t);
    div('toast__name', text, title);
    div('toast__sub', text, sub);
  }, `quest:${key}`);
  const tell = (n: QuestNews) => {
    switch (n.t) {
      case 'taken': toast(n.q.def.id, 'goal', n.q.def.name, task(n.q.def)); break;
      case 'progress': toast(n.q.def.id, 'goal', n.q.def.name, progressText(n.q) || objective(n.q, state.quests.carrying)); break;
      case 'ready': toast(n.q.def.id, 'ready', n.q.def.name, `Done. ${objective(n.q, null, state.world?.nodes)}`, 'is-gold'); break;
      case 'dropped': toast(n.q.def.id, 'crate', 'You dropped the crate', objective(n.q, null), 'is-bad'); break;
      case 'done': push({ node: null, tone: 'quest', icon: iconClass('mk', 'done'), title: n.def.name, text: `Complete. ${rewards(n.def).join(', ')}` }); break;
    }
  };
  ui.on('local:quests', () => {
    const before = log;
    log = state.quests;
    const baseline = first && performance.now() - start < BASELINE_MS;
    first = false;
    if (!baseline) for (const n of questNews(before, log, tracking.gaveUp)) tell(n);
  });

  // ── My tales ──
  // A log that was there before me is what the next change is measured by. Only an empty one waits for its baseline.
  let tales: TaleLog = state.tales, firstTales = tales.log.length === 0 && tales.done.size === 0;
  ui.on('local:tales', () => {
    const before = tales;
    tales = state.tales;
    const baseline = firstTales && performance.now() - start < BASELINE_MS;
    firstTales = false;
    if (baseline) return;
    for (const n of taleNews(before, tales)) {
      const c = state.classId ?? 'warrior';
      switch (n.t) {
        case 'taken': toast(n.d.id, 'goal', n.d.name, taleTask(n.w, n.d, c)); break;
        case 'progress': toast(n.d.id, 'goal', n.d.name, `${n.line.label} ${countText(n.line)}`.trim()); break;
        case 'ready': if (!isErrand(n.d)) toast(n.d.id, 'ready', n.d.name, `Done. ${taleTask(n.w, n.d, c)}`, 'is-gold'); break;
        case 'done': push({ node: null, tone: 'quest', icon: iconClass('mk', 'done'), title: n.d.name, text: `Complete. ${rewardWords(n.d).join(', ')}` }); break;
      }
    }
  });
  ui.on('aura', (ev) => { if (ev.on && ev.aura === 'rested' && ev.dst === state.me?.id) toaster.show((t) => { div(`toast__art ${iconClass('sv', 'rest')}`, t); const x = div('toast__text', t); div('toast__name', x, 'Well rested'); div('toast__sub', x, AURAS.rested!.desc); }, 'rested'); });
  ui.on('learned', (ev) => {
    if (ui.windows.isOpen('trainer')) return;
    toaster.show((t) => { div(`toast__art ${iconClass('ab', ev.abil)}`, t); const x = div('toast__text', t); div('toast__name', x, lessonName(ev)); div('toast__sub', x, 'Learned'); }, `learned:${ev.abil}`);
  });

  // Said once a day, at the moment it becomes true: from then on the numbers would look broken.
  let tired = state.sieges.some(isDayDone);
  ui.on('local:sieges', () => {
    const s = state.sieges.find(isDayDone);
    if (s && !tired) toast('day', 'done', 'A full day\'s work', 'For today, more counts a quarter. Tomorrow counts in full again.', 'is-gold');
    tired = !!s;
  });

  return {
    get ending() { return current?.weight === 'end'; },
    update(_dt, now) {
      sieges.update(now);
      while (held.length && now - held[0]!.at > HOLD_MS) { const w = held.shift()!; if (!sieges.covers(w.id)) push({ ...w.m, text: sieges.cutOff(w.id) || w.m.text }); }
      while (cries.length && now - cries[0]!.at > CRIER_MS) {
        const c = cries.shift()!;
        if (!told.some((t) => Math.abs(t.at - c.at) < CRIER_MS * 3 && c.text.includes(t.name))) announcer.note(c.text, 'zone');
      }
      const gives = !!current && queue.length > 0 && !isNear(current.node, here()) && isNear(queue[0]!.node, here()) && now - since > GLANCE_MS;
      if (now < until && !gives) return;
      current = null;
      if (!el.hidden) el.hidden = true;
      // One big thing at a time: a place name or a new level goes first.
      if (now < announcer.busyUntil) return;
      const next = queue.shift();
      if (next) show(next, now);
    },
  };
}
