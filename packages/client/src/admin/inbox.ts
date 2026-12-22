import type { NodeId } from '@frontier/shared';
import type { DirectiveRecord } from '@frontier/shared/admin';
import { irreversible, passing } from './actions.ts';
import { failure } from './api.ts';
import { createAskPanel } from './askPanel.ts';
import { drawDecision } from './decision.ts';
import type { Desk } from './desk.ts';
import { createEditor, type Editor } from './editor.ts';
import { ask, button, div, h, icon, isHeld, p, rebuild, tell } from './kit.ts';
import { createWarMap } from './map.ts';
import { ago, byPlace, TENSION_TEXT, whatMoved, whereIs } from './words.ts';

export interface Inbox { update(): void; /** A key pressed while nothing else wants it. True when it meant something here. */ key(k: string): boolean; readonly unsaved: boolean }

/** The heart of the page: one proposal at a time, and the three things to do with it. */
export function createInbox(desk: Desk, mount: HTMLElement): Inbox {
  const { api } = desk;
  const el = div('inbox', mount);
  const rail = h('section', 'rail', el, { 'aria-label': 'Waiting proposals' });
  const head = h('h2', 'rail__h', rail, { text: 'Waiting for you' });
  const queue = h('ul', 'queue', rail);
  const main = h('section', 'de', el, { 'aria-label': 'Proposal' });
  const notice = div('de__notice', main);
  notice.setAttribute('role', 'alert');
  const sheet = div('de__sheet', main);
  const bar = div('bar', main);
  const side = h('aside', 'in__side', el, { 'aria-label': 'Map of the war' });
  const map = createWarMap(side, (id) => { const at = shown && byPlace(shown.diff, shown.directive).findIndex((g) => g.place === id); if (at != null && at >= 0) sheet.querySelectorAll('.cg')[at]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  const caption = p('in__cap', side, 'The numbers are the actions of this proposal.');
  const editAt = div('ed', mount);
  editAt.hidden = true;
  const asking = createAskPanel(desk, rail, (r) => { if (!shown || shown.status !== 'PENDING_APPROVAL') open(r); });

  /** `opened` is what the game master has knowingly seen; `shown` is how it stands now. */
  let opened: DirectiveRecord | null = null, shown: DirectiveRecord | null = null, editor: Editor | null = null, busy = false, drawn = '', listed = '';

  const no = button('Reject', 'b--red-line', bar, () => void reject(), 'R');
  const edit = button('Edit', 'b--plain', bar, () => startEdit(), 'E');
  const yes = button('Approve', 'b--go', bar, () => void approve(), 'A');
  const hint = div('bar__hint', bar);

  const open = (r: DirectiveRecord | null) => { opened = shown = r; drawn = ''; draw(); window.scrollTo({ top: 0 }); };
  const next = (after: string) => { const rest = (desk.pending ?? []).filter((x) => x.id !== after); open(rest[0] ?? null); };

  const drawQueue = () => {
    // What is open on the right may be newer than the last refresh.
    const list = (desk.pending ?? []).map((r) => (shown && r.id === shown.id && shown.revision > r.revision ? shown : r));
    const key = JSON.stringify([shown?.id, desk.pending === null, list.map((r) => [r.id, r.revision, r.directive.summary, r.violations.length, ago(r.createdAt, Date.now())])]);
    if (key === listed || isHeld()) return;
    listed = key;
    head.textContent = desk.pending === null ? 'Waiting for you' : list.length === 0 ? 'Nothing is waiting' : list.length === 1 ? 'One is waiting' : `${list.length} are waiting`;
    rebuild(queue, () => {
      for (const r of list) {
        const b = h('button', 'q', h('li', '', queue), { type: 'button', 'data-k': r.id, ...(r.id === shown?.id ? { 'aria-current': 'true' } : {}) });
        const top = div('q__t', b);
        h('span', `ten is-${r.directive.tension}`, top, { text: TENSION_TEXT[r.directive.tension]?.label ?? r.directive.tension });
        h('span', 'q__a', top, { text: ago(r.createdAt, Date.now()) });
        div('q__s', b, r.directive.summary);
        if (r.violations.length) div('q__x', b, 'Blocked right now');
        b.addEventListener('click', () => { if (r.id !== shown?.id) open(desk.pending?.find((x) => x.id === r.id) ?? r); });
      }
    });
  };

  const draw = () => {
    if (isHeld()) return;
    const moved = opened && shown ? whatMoved(opened, shown) : null, closed = shown !== null && shown.status !== 'PENDING_APPROVAL';
    const key = JSON.stringify([shown, moved, desk.pending === null, [...desk.nodes.values()].map((n) => [n.owner, n.tier, n.stronghold, n.ruined])]);
    if (key !== drawn) {
      drawn = key;
      notice.hidden = !moved;
      rebuild(notice, () => {
        if (!moved) return;
        h('h2', 'de__nh', notice, { text: moved.title });
        const l = h('ul', '', notice);
        for (const x of moved.lines) h('li', '', l, { text: x });
        const ok = closed ? button('Go to the next one', 'b--plain', notice, () => next(shown!.id)) : button('Got it', 'b--plain', notice, () => { opened = shown; drawn = ''; draw(); yes.focus(); });
        ok.dataset.k = 'seen';
      });
      rebuild(sheet, () => {
        if (shown) { drawDecision(sheet, desk, shown, closed ? undefined : { fix: (i) => startEdit(i), look: (id) => map.hot(id) }); return; }
        const none = div('empty', sheet);
        icon('mk', 'done', none, 'empty__i');
        h('h2', '', none, { text: desk.pending === null ? 'Looking for proposals…' : 'The inbox is empty' });
        p('', none, desk.pending === null ? '' : 'Nothing changes in the world until you approve it. Ask the DM for a proposal, or come back when it has one.');
      });
      const marks = new Map<NodeId, string>();
      if (shown) for (const e of shown.diff) { const at = whereIs(e, shown.directive); if (at) { const n = String(e.action + 1), had = marks.get(at); marks.set(at, !had ? n : had.split(', ').includes(n) ? had : `${had}, ${n}`); } }
      map.update(desk.nodes, desk.overview?.sieges ?? [], marks);
      caption.hidden = marks.size === 0;
    }
    bar.hidden = !shown || closed;
    if (!shown || closed) return;
    const blocked = shown.violations.length > 0;
    yes.disabled = busy || blocked;
    no.disabled = edit.disabled = busy;
    hint.textContent = blocked ? 'Blocked by the guardrails. Edit it, or reject it.' : shown.directive.actions.length === 0 ? 'Approving this changes nothing.' : '';
  };

  const startEdit = (without?: number) => {
    if (!shown || busy || editor) return;
    el.hidden = true; editAt.hidden = false;
    editor = createEditor(desk, editAt, shown, without, (r) => {
      editor = null;
      editAt.replaceChildren(); editAt.hidden = true; el.hidden = false;
      if (r) { open(r); tell('Saved. It still needs your approval.'); void desk.refresh(); }
      edit.focus();
    });
  };

  /** Look once more right before a decision: a proposal is approved as it is now, or not at all. */
  const stillTheSame = async (): Promise<DirectiveRecord | null> => {
    const now = await api.get(shown!.id);
    shown = now;
    const moved = whatMoved(opened!, now);
    draw();
    drawQueue();
    if (moved) { notice.scrollIntoView({ block: 'center' }); notice.querySelector('button')?.focus(); return null; }
    return now;
  };
  const guarded = async (what: () => Promise<void>) => {
    if (!shown || !opened || busy) return;
    busy = true; draw();
    const id = shown.id;
    try { await what(); } catch (err) {
      const f = failure(err);
      if (f.record) { shown = f.record; tell('This has changed in the meantime. Nothing was done.', 'bad'); }
      else if (f.code === 'violations') { shown = await api.get(id).catch(() => shown); tell('The world has moved: this is blocked now. Nothing was done.', 'bad'); }
      else if (f.status === 0 || f.status >= 500) {
        // It may or may not have arrived. Only the server knows.
        const now = await api.get(id).catch(() => null);
        if (now && now.status !== 'PENDING_APPROVAL') { shown = now; tell(`The answer got lost, but it went through: ${now.status === 'APPROVED' ? 'approved' : 'decided'}.`); }
        else tell(now ? `${f.message} It is still waiting; nothing was done.` : `${f.message} Check here again before you repeat this.`, 'bad');
      } else tell(f.message, 'bad');
    }
    busy = false; drawn = ''; draw();
  };

  const approve = () => guarded(async () => {
    const r = await stillTheSame();
    if (!r || r.violations.length) return;
    const d = r.directive, forGood = irreversible(d), brief = passing(d), rest = d.actions.length - forGood.length - brief;
    const note = await ask({
      title: 'Approve this and apply it now?', yes: 'Approve and apply', tone: 'calm',
      body: (into) => {
        p('dlg__sum', into, d.summary);
        if (forGood.length) {
          h('h3', '', into, { text: 'This cannot be taken back' });
          const l = h('ul', 'dlg__l', into);
          for (const x of forGood) h('li', '', l, { text: x });
        }
        const more = [brief && `${brief === 1 ? 'One change ends' : `${brief} changes end`} by itself after a while.`.replace('changes end by itself', 'changes end by themselves'), rest > 0 && `${rest === 1 ? 'One other change' : `${rest} other changes`} to the enemy's forces.`].filter(Boolean).join(' ');
        if (more) p('', into, more);
        if (!d.actions.length) p('', into, 'It contains no actions, so nothing in the world will change.');
      },
      text: { label: 'Note (optional)', required: false, max: 500, hint: 'It goes into the history, and the DM reads it too. Don\'t write player names here.' },
    });
    if (note === null) return;
    const done = await api.approve(r.id, r.revision, note);
    tell(done.status === 'APPROVED' ? 'Approved. The world has changed.' : `The server answered: ${done.status.toLowerCase()}.${done.note ? ` ${done.note}` : ''}`, done.status === 'APPROVED' ? 'good' : 'bad');
    next(r.id);
    void desk.refresh();
  });

  const reject = () => guarded(async () => {
    const r = await stillTheSame();
    if (!r) return;
    const reason = await ask({
      title: 'Reject this proposal?', yes: 'Reject', tone: 'danger', body: (into) => { p('dlg__sum', into, r.directive.summary); p('', into, 'Nothing in the world changes. The DM reads your reason before its next proposal. Don\'t write player names here.'); },
      text: { label: 'Reason', required: true, max: 500, ready: ['Too soon', 'Too hard for who is online', 'Not fun for players', 'Wrong place'] },
    });
    if (reason === null) return;
    await api.reject(r.id, r.revision, reason);
    tell('Rejected. Nothing has changed in the world.');
    next(r.id);
    void desk.refresh();
  });

  return {
    get unsaved() { return editor?.dirty ?? false; },
    update() {
      const list = desk.pending ?? [];
      if (!shown && list.length) { opened = shown = list[0]!; drawn = ''; }
      else if (shown && !busy) {
        const now = list.find((r) => r.id === shown!.id), id = shown.id;
        if (now) shown = now;
        // It has left the inbox and not through here: find out how it ended.
        else if (desk.pending && !desk.trouble && shown.status === 'PENDING_APPROVAL') void api.get(id).then((r) => { if (shown?.id === id && !busy) { shown = r; draw(); editor?.latest(r); } }, () => {});
      }
      if (shown) editor?.latest(shown);
      drawQueue(); draw(); asking.update();
    },
    key(k) {
      if (editor) return false;
      const list = desk.pending ?? [], at = list.findIndex((r) => r.id === shown?.id);
      if (k === 'a' && !yes.disabled && !bar.hidden) void approve();
      else if (k === 'e' && !bar.hidden) startEdit();
      else if (k === 'r' && !bar.hidden) void reject();
      else if (k === 'j' && list[at + 1]) open(list[at + 1]!);
      else if (k === 'k' && at > 0) open(list[at - 1]!);
      else return false;
      drawQueue();
      return true;
    },
  };
}
