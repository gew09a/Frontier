import type { CouncilRow, CouncilView, NodeId, Order, OrderType } from '@frontier/shared/frontline';
import { failure, type FrontAsk } from './api.ts';
import type { Desk } from './desk.ts';
import { ask, button, div, h, isHeld, labelled, p, rebuild, select, tell } from './kit.ts';

/**
 * The game master of the second world. What he proposes lies here until somebody says yes or no; only a yes reaches the war (server world/frontline/master).
 * Everything that is written here comes with the answer: this page knows nothing of the war by itself.
 */
const BEAT_MS = 5000;
const KINDS: readonly { id: OrderType; label: string }[] = [{ id: 'lieutenant', label: 'Send a lieutenant with a warband' }, { id: 'aim', label: 'Give a warlord something to want' }, { id: 'raid', label: 'Raid the supply for some hours' }, { id: 'rift', label: 'Raise a war gate behind the lines' }, { id: 'siege', label: 'Counter-siege' }, { id: 'night', label: 'Night attack, announced' }, { id: 'rumour', label: 'Rumour, with or without a bounty' }];
const FOR = [{ id: '', label: 'No bounty' }, { id: 'escort', label: 'Walking a wagon home' }, { id: 'hold', label: 'Holding a banner' }, { id: 'camp', label: 'Clearing a camp' }, { id: 'trouble', label: 'Ending trouble behind the lines' }];
const PHASE: Readonly<Record<string, string>> = { enemy: 'Theirs', contested: 'Fought over', staging: 'Waiting for wagons', front: 'Ours, at the front', pacified: 'Ours, at peace' };
const ago = (at: number): string => { const m = Math.max(0, Math.round((Date.now() - at) / 60_000)); return m < 1 ? 'just now' : m < 90 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };

export function createFrontTab(desk: Desk, mount: HTMLElement): { open(): void } {
  const el = div('fr', mount), top = div('fr__top', el), left = h('section', '', top, { 'aria-label': 'Waiting for you' }), right = h('section', '', top, { 'aria-label': 'Write an order' }), war = h('section', '', el, { 'aria-label': 'The war' }), log = h('section', '', el, { 'aria-label': 'What was ordered' });
  let view: CouncilView | null = null, trouble = '', drawn = '', timer = 0, busy = false;
  // What is being written is kept while the rest of the page follows the war.
  let kind: OrderType = 'lieutenant'; const w = { from: '', to: '', men: 8, hours: 2, inHours: 8, who: '', place: '', text: '', bounty: '', pieces: 12, for: 12 };

  const load = async (): Promise<void> => { try { view = await desk.api.front(); trouble = ''; } catch (err) { trouble = failure(err).message; } draw(); };
  const send = async (what: FrontAsk, done: string): Promise<void> => {
    if (busy) return;
    busy = true;
    try { view = await desk.api.frontAsk(what); tell(done); } catch (err) { tell(failure(err).message, 'bad'); await load(); } finally { busy = false; }
    draw();
  };
  const say = async (o: CouncilRow, yes: boolean): Promise<void> => {
    const note = await ask({ title: yes ? 'Say yes to this?' : 'Put it away?', tone: yes ? 'danger' : 'calm', body: (into) => { p('', into, o.said); if (yes) p('', into, o.order.type === 'night' ? 'Everybody is told at once, and it cannot be called back.' : 'It begins at once and cannot be called back.'); }, yes: yes ? 'Yes, let it happen' : 'No, put it away', text: { label: 'A word on it, if you like', required: false, max: 400 } });
    if (note === null) return;
    await send(yes ? { do: 'yes', id: o.id, order: o.order, ...(note ? { note } : {}) } : { do: 'no', id: o.id, ...(note ? { note } : {}) }, yes ? 'So be it.' : 'Put away.');
  };

  const card = (o: CouncilRow, into: HTMLElement): void => {
    const c = h('article', `fr__o ${o.objections.length ? 'is-off' : ''}`, into); div('fr__s', c, o.said); div('fr__w', c, o.by === 'rules' ? `${o.why} (The plain master, ${ago(o.at)})` : `${o.why ? `${o.why} ` : ''}Written at the desk, ${ago(o.at)}.`);
    if (o.objections.length) div('fr__n', c, `Not as things stand: ${o.objections.join(' ')}`);
    const b = div('fr__b', c), yes = button('Yes', 'b--go', b, () => void say(o, true)); yes.disabled = o.objections.length > 0; yes.dataset.k = `yes${o.id}`;
    button('No', 'b--red-line', b, () => void say(o, false)).dataset.k = `no${o.id}`;
    button('Change it', 'b--plain', b, () => { take(o.order); void send({ do: 'no', id: o.id, note: 'Taken up again to change it.' }, 'It is on the right now, to be changed.'); });
  };
  /** An order that lies here, back into the form. */
  const take = (o: Order): void => {
    kind = o.type;
    if ('from' in o) w.from = o.from; if ('to' in o) w.to = o.to; if ('men' in o) w.men = o.men; if ('hours' in o) w.hours = o.hours;
    if (o.type === 'aim') w.to = o.at; if (o.type === 'raid' || o.type === 'rumour') w.to = o.node; if (o.type === 'lieutenant') w.who = o.who; if (o.type === 'night') w.inHours = o.inHours; if (o.type === 'rift') w.place = o.place;
    if (o.type === 'rumour') { w.text = o.text; w.bounty = o.bounty?.for ?? ''; if (o.bounty) { w.pieces = o.bounty.pieces; w.for = o.bounty.hours; } }
  };
  const written = (): Order => {
    const from = w.from as NodeId, to = w.to as NodeId, { men } = w;
    switch (kind) {
      case 'aim': return { type: 'aim', from, at: to, hours: w.hours }; case 'lieutenant': return { type: 'lieutenant', who: w.who, from, to, men }; case 'raid': return { type: 'raid', node: to, hours: w.hours }; case 'rift': return { type: 'rift', place: w.place };
      case 'siege': return { type: 'siege', from, to, men }; case 'night': return { type: 'night', from, to, men, inHours: w.inHours }; case 'rumour': return { type: 'rumour', node: to, text: w.text.trim(), bounty: w.bounty ? { for: w.bounty as 'hold', pieces: w.pieces, hours: w.for } : null };
    }
  };
  const form = (v: CouncilView): void => {
    h('h2', 'sec', right, { text: 'Write one yourself' });
    const f = div('fr__f', right), again = (): void => { drawn = ''; draw(); };
    const pick = (label: string, list: readonly { id: string; label: string }[], key: 'from' | 'to' | 'who' | 'place' | 'bounty', hint = ''): void => { if (!list.some((o) => o.id === w[key])) w[key] = list[0]?.id ?? ''; const s = select(list, w[key], (x) => { w[key] = x; again(); }); s.dataset.k = `f.${key}`; labelled(f, label, s, hint); };
    const number = (label: string, key: 'men' | 'hours' | 'inHours' | 'pieces' | 'for', lo: number, hi: number, step = 1): void => { const i = h('input', 'in', null, { type: 'number', min: String(lo), max: String(hi), step: String(step) }); i.value = String(w[key]); i.dataset.k = `f.${key}`; i.addEventListener('input', () => { w[key] = Number(i.value); }); labelled(f, label, i, `${lo} to ${hi}`); };
    const ours = v.ours.map((n) => ({ id: n.id, label: n.name }));
    const s = select(KINDS, kind, (x) => { kind = x as OrderType; again(); }); s.dataset.k = 'f.kind'; labelled(f, 'What', s);
    if (kind === 'lieutenant') pick('Who', v.lieutenants.map((l) => ({ id: l.id, label: l.name })), 'who');
    if (['lieutenant', 'siege', 'night', 'aim'].includes(kind)) pick('From', v.means.map((n) => ({ id: n.id, label: `${n.name}, up to ${n.can} men` })), 'from', 'Whoever marches is missing there.');
    if (kind === 'rift') pick('Where', v.grounds.map((g) => ({ id: g.id, label: `Near ${g.near}` })), 'place', v.grounds.length ? '' : 'There is no ground for one now.'); else pick(kind === 'raid' ? 'Wagons to and from' : kind === 'rumour' ? 'About' : 'Against', ours, 'to');
    if (['lieutenant', 'siege', 'night'].includes(kind)) number('Men', 'men', 3, 45);
    if (kind === 'aim') number('Hours', 'hours', 1, 12); if (kind === 'raid') number('Hours', 'hours', 1, 4); if (kind === 'night') number('In how many hours', 'inHours', 4, 24);
    if (kind === 'rumour') { const t = h('textarea', 'in', null, { rows: 3, maxlength: 200 }); t.value = w.text; t.dataset.k = 'f.text'; t.addEventListener('input', () => { w.text = t.value; }); labelled(f, 'What people say', t, 'Everybody reads it as it stands here.'); pick('Bounty', FOR, 'bounty'); if (w.bounty) { number('Pieces of stuff, once for each', 'pieces', 4, 40, 2); number('For how many hours', 'for', 1, 24); } }
    button('Lay it down here', 'b--brass', f, () => void send({ do: 'propose', order: written() }, 'It lies on the left. Nothing has happened yet.')).dataset.k = 'f.go';
  };
  function draw(): void {
    const key = JSON.stringify([view && { ...view, snapshot: { ...view.snapshot, takenAt: '' } }, trouble, kind]);
    // Nobody writes against a page that is being rebuilt under his hands.
    const at = document.activeElement; if (key === drawn || isHeld() || (drawn !== '' && at instanceof HTMLElement && right.contains(at) && (at.tagName === 'TEXTAREA' || at.tagName === 'INPUT'))) return;
    drawn = key;
    const v = view;
    rebuild(left, () => {
      h('h2', 'sec', left, { text: 'Waiting for your yes' });
      if (trouble) p('none', left, trouble);
      if (!v) return;
      const waiting = v.orders.filter((o) => o.status === 'waiting');
      if (!waiting.length) p('none', left, 'Nothing. He looks at the war by himself now and then, and writes down what he would do.');
      for (const o of waiting) card(o, left);
      const b = div('fr__b', left); b.style.marginTop = '14px'; button('Ask him now', 'b--brass', b, () => void send({ do: 'propose', order: null }, 'He has written something down.')).dataset.k = 'ask';
    });
    rebuild(right, () => { if (v) form(v); });
    rebuild(war, () => {
      if (!v) return;
      const s = v.snapshot; h('h2', 'sec', war, { text: `The war: ${s.lands.map((l) => `${l.name} ${l.ours} of ${l.of}`).join(', ')}` });
      p('', war, `${s.people.online} online, at most ${s.people.most24} today. ${Math.round(s.people.minutes.h24 / 6) / 10} hours played in the last 24, ${s.people.deathsPerHour} deaths in an hour of play. This week ${s.week.taken} taken, ${s.week.lost} lost, ${s.week.held} held, ${s.week.robbed} of ${s.week.wagons} wagons robbed.${s.trouble.length ? ` Behind the lines: ${s.trouble.map((t) => `${t.kind} near ${s.nodes.find((n) => n.id === t.near)?.name ?? t.near}, stage ${t.stage + 1}`).join('; ')}.` : ''}`);
      const t = h('table', 'tb', div('scroll', war)), hr = h('tr', '', h('thead', '', t)); for (const x of ['Place', 'How it stands', 'Soldiers', 'Their troops', 'Goods', 'Played there today']) h('th', '', hr, { scope: 'col', text: x });
      const b = h('tbody', '', t); for (const n of s.nodes) { if (s.lands.find((l) => l.id === n.land)?.mode === 'far') continue; const r = h('tr', '', b); h('th', '', r, { scope: 'row', text: n.name }); for (const x of [PHASE[n.phase] ?? n.phase, n.troops ? '' : String(n.garrison), n.troops ? String(n.troops) : '', n.troops ? '' : String(n.goods), n.minutes24 ? `${n.minutes24} min` : '']) h('td', '', r, { text: x }); }
    });
    rebuild(log, () => {
      const past = v?.orders.filter((o) => o.status !== 'waiting') ?? []; if (!past.length) return;
      h('h2', 'sec', log, { text: 'What was ordered, and what came of it' });
      const l = h('ul', 'fr__log', log); for (const o of past) { const li = h('li', '', l); div(`st is-${o.status}`, li, o.status); const d = div('', li); div('', d, o.said); div('fr__w', d, [o.outcome, o.note ? `"${o.note}"` : null, ago(o.decidedAt ?? o.at)].filter(Boolean).join(' ')); }
    });
  }
  const beat = async (): Promise<void> => { window.clearTimeout(timer); if (mount.hidden) return; if (!busy && !document.hidden && !document.querySelector('dialog[open]')) await load(); timer = window.setTimeout(() => void beat(), BEAT_MS); };
  return { open() { void beat(); } };
}
