import { CLASSES, CLASS_IDS, TREES, type ProvingClientMsg, type ProvingState, type TreeId } from '@frontier/shared';
import { BOSSES, BOT_SKILLS, FOES_MOST, GROUPS, MODES, POWER, RANK, lessonsAt, modeOf, bossOf, kindsToChoose, pointsAt, usualKit, type BossId, type BotSkill, type FoeChoice, type GroupId, type Kit, type ModeId, type Side } from '@frontier/shared/proving';
import { mayBegin, personOf } from '../../game/proving.ts';
import { div, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import { createRoomPart } from './room.ts';
import { SIDE_NAMES, isField } from './words.ts';

const SKILL: Readonly<Record<BotSkill, readonly [string, string]>> = {
  new: ['Beginner', 'Reacts late and forgets half of what it can do'], good: ['Good', 'Plays like somebody who knows the class'], best: ['Flawless', 'Reacts faster than a person can. For measuring'],
};
const ROLE = { tank: 'Protects', healer: 'Heals', damage: 'Damage' } as const;
/** What somebody of this rank has learned, in words. */
const rankWords = (rank: number): string => `${Math.round(lessonsAt(rank) * 100)}% of the lessons, ${pointsAt(rank)} talent points`;

interface Choice<T> { readonly el: HTMLElement; set(v: T): void }
/** Some buttons of which one is on. */
function choice<T extends string | number | null>(into: Element, label: string, list: readonly { v: T; name: string; sub?: string; icon?: string; tip?: string }[], pick: (v: T) => void): Choice<T> {
  const el = div('pv__choice', into); el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', label);
  const all = list.map((o) => {
    const b = h('button', 'pv__opt', el, { type: 'button', role: 'radio', ...(o.tip ? { title: o.tip } : {}) });
    keepFocusOut(b);
    if (o.icon) div(`pv__art ${o.icon}`, b);
    const t = div('', b); div('pv__name', t, o.name); if (o.sub) div('pv__sub', t, o.sub);
    b.addEventListener('click', () => pick(o.v));
    return { v: o.v, b };
  });
  return { el, set(v) { for (const o of all) { const on = o.v === v; o.b.classList.toggle('is-on', on); o.b.setAttribute('aria-checked', String(on)); } } };
}
/** A number between two others. It is said while one pulls, and counts when one lets go. */
function slider(into: Element, label: string, o: { least: number; most: number; step?: number }, words: (v: number) => string, done: (v: number) => void): { set(v: number): void } {
  const el = h('label', 'pv__slide', into); h('span', 'pv__label', el, { text: label });
  const input = h('input', '', el, { type: 'range', min: o.least, max: o.most, step: o.step ?? 1, 'aria-label': label }), say = textOf(h('span', 'pv__say', el));
  input.addEventListener('input', () => say(words(Number(input.value)))); input.addEventListener('change', () => { done(Number(input.value)); input.blur(); });
  return { set(v) { if (document.activeElement !== input) { input.value = String(v); say(words(v)); } } };
}

/** The one window of the Proving Ground: what is played, what I fight as, and who fills the empty places. Every change goes to the server at once; what it answers is what is shown. */
export function createProvingWindow(ui: Ui): void {
  const { state, intents } = ui.g, win = ui.windows.create({ id: 'proving', title: 'Proving Ground', modal: true, group: 'all' });
  const send = (m: ProvingClientMsg): void => intents.proving(m), now = (): ProvingState | null => state.proving?.s ?? null;
  const mine = (): Kit => personOf(state.proving, state.me?.id ?? -1)?.kit ?? usualKit(state.classId ?? 'warrior');
  const kit = (change: Partial<Kit>): void => send({ t: 'proving', do: 'kit', kit: { ...mine(), ...change } });
  const bots = (change: Partial<Pick<ProvingState, 'fill' | 'skill' | 'lineUp'>>): void => { const s = now(); if (s) send({ t: 'proving', do: 'bots', fill: s.fill, skill: s.skill, lineUp: s.lineUp, ...change }); };
  const foes = (change: Partial<FoeChoice>): void => { const s = now(); if (s) send({ t: 'proving', do: 'foes', foes: { ...s.foes, ...change } }); };
  const room = createRoomPart(ui, win.body), body = div('pv', win.body), left = div('pv__col', body), right = div('pv__col', body), head = (into: Element, text: string): HTMLElement => h('h3', 'pv__h', into, { text });

  head(left, 'You fight as');
  const cls = choice(left, 'Class', CLASS_IDS.map((id) => ({ v: id, name: CLASSES[id].name, icon: iconClass('cl', id) })), (classId) => { if (classId !== mine().classId) kit({ classId, tree: usualKit(classId).tree }); });
  const trees = CLASS_IDS.map((id) => ({ id, row: choice<TreeId>(left, 'Talents', TREES[id].map((t) => ({ v: t.id, name: t.name, sub: ROLE[t.role] })), (tree) => kit({ tree })) }));
  const power = slider(left, 'Gear', POWER, (v) => `Power ${v}${v === POWER.least ? ', crude' : v === POWER.most ? ', the best there is' : ''}`, (v) => kit({ power: v })), rank = slider(left, 'Rank', RANK, (v) => `${v}: ${rankWords(v)}`, (v) => kit({ rank: v }));
  const later = div('pv__note', left, 'You are in a fight. Changes count from the next one.'), laterShown = shownOf(later);
  div('pv__note', left, `Your talents are chosen for you. Press ${ui.key('talents')} to change single points; choosing another tree, gear or rank here puts them back.`);
  const side = (head(left, 'Your side'), choice<Side | null>(left, 'Side', [{ v: 0, name: SIDE_NAMES[0] }, { v: 1, name: SIDE_NAMES[1] }, { v: null, name: 'Watch' }], (v) => send({ t: 'proving', do: 'side', side: v })));
  side.el.classList.add('is-sides');
  // On the field there is one side.
  const takes = choice<Side | null>(left, 'Take part', [{ v: 0, name: 'Fight' }, { v: null, name: 'Watch' }], (v) => send({ t: 'proving', do: 'side', side: v }));

  const decides = textOf(div('pv__note is-theirs', right));
  head(right, 'Fight');
  const modes = (['people', 'boss', 'foes'] as const).map((against) => choice<ModeId>(right, 'Mode', MODES.filter((m) => m.against === against).map((m) => ({ v: m.id, name: m.name })), (v) => send({ t: 'proving', do: 'mode', mode: v })));
  // Against whom: a boss, or what one person wants to try himself on.
  const theBoss = div('pv__block', right); head(theBoss, 'Boss');
  const boss = choice<BossId>(theBoss, 'Boss', BOSSES.map((b) => ({ v: b.id, name: b.name })), (v) => foes({ boss: v })), asks = textOf(div('pv__note', theBoss));
  const theFoes = div('pv__block', right); head(theFoes, 'Enemies');
  const group = choice<GroupId>(theFoes, 'Enemies', GROUPS.map((g) => ({ v: g.id, name: g.name })), (v) => foes({ group: v })); group.el.classList.add('is-many');
  const any = div('pv__any', theFoes), kind = h('select', 'pv__pick', any, { 'aria-label': 'Which enemy' }), count = h('select', 'pv__pick', any, { 'aria-label': 'How many' });
  kind.addEventListener('change', () => { foes({ kind: kind.value as FoeChoice['kind'] }); kind.blur(); });
  for (let n = 1; n <= FOES_MOST; n++) h('option', '', count, { value: n, text: n === 1 ? 'One of them' : `${n} of them` });
  count.addEventListener('change', () => { foes({ count: Number(count.value) }); count.blur(); });
  // Hundreds of names: only when somebody wants to see them.
  const fillKinds = (): void => { if (kind.options.length > 0) return; for (const e of kindsToChoose()) h('option', '', kind, { value: e.id, text: e.rank === 'elite' ? `${e.name} (elite)` : e.name }); };
  const theirs = div('pv__block', right), foePower = slider(theirs, 'Strength', POWER, (v) => `Power ${v}`, (v) => foes({ power: v }));
  head(right, 'Empty places');
  const fill = choice(right, 'Empty places', [{ v: 1, name: 'Bots' }, { v: 0, name: 'Nobody' }], (v) => bots({ fill: v === 1 }));
  const skill = choice<BotSkill>(right, 'How good the bots are', BOT_SKILLS.map((v) => ({ v, name: SKILL[v][0], tip: SKILL[v][1] })), (v) => bots({ skill: v }));
  const line = div('pv__line', right);
  /** One place of a side: a class with its tree. */
  const places = ([0, 1] as const).map((s) => {
    const col = div(`pv__team is-${s ? 'east' : 'west'}`, line), name = div('pv__teamname', col, SIDE_NAMES[s]);
    return { col, name, picks: Array.from({ length: 5 }, (_, i) => {
      const el = h('select', 'pv__pick', col, { 'aria-label': `${SIDE_NAMES[s]}, place ${i + 1}` });
      for (const c of CLASS_IDS) { const g = h('optgroup', '', el, { label: CLASSES[c].name }); for (const t of TREES[c]) h('option', '', g, { value: t.id, text: `${CLASSES[c].name}: ${t.name}` }); }
      el.addEventListener('change', () => {
        const st = now(), classId = CLASS_IDS.find((c) => TREES[c].some((t) => t.id === el.value)); el.blur(); if (!st || !classId) return;
        const change = (list: readonly Kit[]): Kit[] => list.map((k, n) => (n === i ? { ...k, classId, tree: el.value as TreeId } : k));
        bots({ lineUp: [s === 0 ? change(st.lineUp[0]) : st.lineUp[0], s === 1 ? change(st.lineUp[1]) : st.lineUp[1]] });
      });
      return el;
    }) };
  });
  const all = (change: Partial<Kit>): void => { const s = now(); if (s) bots({ lineUp: [s.lineUp[0].map((k) => ({ ...k, ...change })), s.lineUp[1].map((k) => ({ ...k, ...change }))] }); };
  const botPower = slider(right, 'Their gear', POWER, (v) => `Power ${v}`, (v) => all({ power: v })), botRank = slider(right, 'Their rank', RANK, (v) => String(v), (v) => all({ rank: v }));
  const rest = div('pv__note', right, 'These are the first five. The others are chosen so that the group has enough tanks and healers.');
  div('pv__note', right, 'A person takes the place of the bot most like them. Changes to the bots count from the next start.');

  const foot = div('pv__foot', win.body), start = h('button', 'btn btn--big', foot, { type: 'button' }), stop = h('button', 'btn btn--plain', foot, { type: 'button', text: 'Stop' }), startShown = shownOf(start), stopShown = shownOf(stop);
  const startText = textOf(h('span', '', start)), startKey = textOf(div('keycap', start)); ui.onKeys(() => startKey(ui.key('respawn')));
  for (const b of [start, stop]) keepFocusOut(b);
  start.addEventListener('click', () => { send({ t: 'proving', do: 'start' }); ui.windows.toggle('proving', false); });
  stop.addEventListener('click', () => send({ t: 'proving', do: 'stop' }));

  const write = (): void => {
    const s = now(), me = personOf(state.proving, state.me?.id ?? -1); if (!s || !me) return;
    const k = me.kit, size = modeOf(s.mode).people;
    cls.set(k.classId); for (const t of trees) { t.row.el.hidden = t.id !== k.classId; t.row.set(k.tree); }
    power.set(k.power); rank.set(k.rank); side.set(me.side); takes.set(me.side); for (const m of modes) m.set(s.mode);
    const field = isField(s), { against } = modeOf(s.mode);
    side.el.hidden = field; takes.el.hidden = !field; theBoss.hidden = against !== 'boss'; theFoes.hidden = against !== 'foes'; theirs.hidden = !field; rest.hidden = size <= 5 || !s.fill;
    boss.set(s.foes.boss); asks(bossOf(s.foes.boss).asks); group.set(s.foes.group); foePower.set(s.foes.power); any.hidden = s.foes.group !== 'any';
    if (!any.hidden) { fillKinds(); if (document.activeElement !== kind) kind.value = s.foes.kind; if (document.activeElement !== count) count.value = String(s.foes.count); } fill.set(s.fill ? 1 : 0); skill.set(s.skill);
    laterShown(s.phase === 'fighting' && me.in);
    skill.el.hidden = line.hidden = !s.fill;
    places[1]!.col.hidden = field; places[0]!.name.textContent = field ? (size > 1 ? 'Your group' : 'In your place while you watch') : SIDE_NAMES[0]; line.classList.toggle('is-one', field);
    places.forEach(({ picks }, x) => picks.forEach((el, i) => { el.hidden = i >= size; if (document.activeElement !== el) el.value = s.lineUp[x as Side][i]?.tree ?? ''; }));
    const first = s.lineUp[0][0]; if (first) { botPower.set(first.power); botRank.set(first.rank); }
    // Shown to everybody, and changed by one.
    const host = s.host === me.id; room.write(); right.classList.toggle('is-locked', !host); for (const e of right.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('button, input, select')) e.disabled = !host;
    decides(host ? '' : `${s.people.find((p) => p.id === s.host)?.name ?? 'Somebody else'} has been in this room longest and chooses this.`);
    startText(s.phase === 'waiting' ? 'Start' : 'Start again'); startShown(mayBegin(s, me.id)); stopShown(host && s.phase !== 'waiting');
  };
  ui.on('local:proving', write);
}
