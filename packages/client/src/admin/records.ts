import { FEEDBACK_NAMES, FEEDBACK_STATES, GOODS, STRONGHOLD_NAMES, TIER_NAMES, coinText, isLopsided, type FeedbackRecord, type FeedbackState } from '@frontier/shared';
import type { AuditEntry, DirectiveRecord, Json, TradedHalf, TradeRecord } from '@frontier/shared/admin';
import type { DirectiveStatus, WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { failure } from './api.ts';
import { drawDecision } from './decision.ts';
import type { Desk } from './desk.ts';
import { drawTextDiff } from './diffView.ts';
import { pretty } from './jsonText.ts';
import { button, div, h, p, select, tell } from './kit.ts';
import { ago, clockTime, placeName, STATUS_TEXT } from './words.ts';

/** Looking back: decisions, everything anybody did, and what the DM gets to see. Loaded when opened, not on the beat. */
export interface RecordTab { open(): void }
const PAGE = 20;

const topClass = (by: Readonly<Record<string, number>>): string => { const [first] = Object.entries(by).sort((a, b) => b[1] - a[1]); return first && first[1] > 0 ? `Mostly ${first[0]}s` : 'Nobody yet'; };

/** A list that grows by pages. */
function pages<T>(mount: HTMLElement, load: (before: string | undefined) => Promise<T[]>, stamp: (t: T) => string, row: (t: T, into: HTMLElement) => void, empty: string): { reload(): void } {
  const list = h('ul', 'rec', mount), foot = div('rec__f', mount);
  let turn = 0;
  const more = async (before?: string) => {
    const mine = turn;
    foot.replaceChildren();
    p('none', foot, 'Loading…');
    try {
      const got = await load(before);
      if (mine !== turn) return;
      foot.replaceChildren();
      for (const t of got) row(t, h('li', '', list));
      if (!list.childElementCount) p('none', foot, empty);
      if (got.length === PAGE) button('Show older ones', 'b--plain', foot, () => void more(stamp(got.at(-1)!)));
    } catch (err) {
      if (mine !== turn) return;
      foot.replaceChildren();
      p('none is-bad', foot, failure(err).message);
      button('Try again', 'b--plain', foot, () => void more(before));
    }
  };
  return { reload() { turn++; list.replaceChildren(); void more(); } };
}

export function createHistoryTab(desk: Desk, mount: HTMLElement): RecordTab {
  let status = '', outcomes: WorldTelemetrySnapshot['history'] = [];
  const head = div('tabh', mount);
  h('h2', 'sec', head, { text: 'What was decided' });
  const pick = select([{ id: '', label: 'Everything' }, ...(['APPROVED', 'REJECTED', 'SUPERSEDED', 'FAILED'] as const).map((id) => ({ id, label: STATUS_TEXT[id] }))], '', (v) => { status = v; list.reload(); });
  pick.setAttribute('aria-label', 'Show only');
  head.append(pick);
  const list = pages<DirectiveRecord>(mount, async (before) => (await desk.api.list({ limit: PAGE, ...(before ? { before } : {}), ...(status ? { status: status as DirectiveStatus } : {}) })), (r) => r.createdAt, (r, li) => {
    if (r.status === 'PENDING_APPROVAL') { li.remove(); return; }
    const det = h('details', 'hr', li), s = h('summary', '', det);
    h('span', `st is-${r.status.toLowerCase()}`, s, { text: STATUS_TEXT[r.status] });
    h('span', 'hr__s', s, { text: r.directive.summary });
    h('span', 'hr__w', s, { text: `Day ${Math.floor(r.gameDay) + 1}, ${ago(r.decidedAt ?? r.createdAt, Date.now())}` });
    const came = outcomes.find((x) => x.summary === r.directive.summary && Math.abs(x.day - r.gameDay) < 1)?.outcome;
    if (r.note || came) { const x = div('hr__o', li); if (r.note) div('', x, `${r.decidedBy ?? 'Someone'} wrote: ${r.note}`); if (came) div('', x, `What came of it: ${came}`); }
    det.addEventListener('toggle', () => {
      if (!det.open || det.childElementCount > 1) return;
      const b = div('hr__b', det);
      drawDecision(b, desk, r);
    });
  }, 'Nothing has been decided yet.');
  return { open() { void desk.api.telemetry().then((t) => { outcomes = t.snapshot.history; }, () => {}).then(() => list.reload()); } };
}

const brief = (v: Json): string => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > 90 ? `${s.slice(0, 88)}…` : s; };
export function createAuditTab(desk: Desk, mount: HTMLElement): RecordTab {
  h('h2', 'sec', div('tabh', mount), { text: 'Everything done through this desk' });
  const list = pages<AuditEntry>(mount, (before) => desk.api.audit({ limit: PAGE, ...(before ? { before } : {}) }), (e) => e.at, (e, li) => {
    const det = h('details', 'hr', li), s = h('summary', '', det);
    h('span', 'hr__w', s, { text: clockTime(e.at) });
    h('code', 'hr__a', s, { text: e.action });
    h('span', 'hr__s', s, { text: e.target ?? '' });
    h('span', 'hr__w', s, { text: e.actor });
    if (e.before !== null || e.after !== null) div('hr__o', li, `${e.before === null ? 'nothing' : brief(e.before)} → ${e.after === null ? 'nothing' : brief(e.after)}`);
    det.addEventListener('toggle', () => { if (det.open && det.childElementCount === 1) drawTextDiff(div('hr__b', det), pretty(e.before), pretty(e.after), ['Before', 'After']); });
  }, 'Nobody has done anything here yet.');
  return { open() { list.reload(); } };
}

const STATE_TEXT: Readonly<Record<FeedbackState, string>> = { new: 'New', seen: 'Seen', planned: 'Planned', done: 'Done', no: 'No' };
/** What players have written, word for word and as nothing but words. The state is a note for ourselves: nothing follows from it. */
export function createFeedbackTab(desk: Desk, mount: HTMLElement): RecordTab {
  const head = div('tabh', mount);
  h('h2', 'sec', head, { text: 'What players have written' });
  h('span', 'hr__w', head, { text: 'Words to read. Nothing in the game follows from them, or from the state you give them.' });
  const list = pages<FeedbackRecord>(mount, (before) => desk.api.feedback({ limit: PAGE, ...(before ? { before } : {}) }), (f) => f.at, (f, li) => {
    const top = div('fbk', li);
    h('span', `st is-${f.kind}`, top, { text: FEEDBACK_NAMES[f.kind] });
    h('span', 'fbk__n', top, { text: f.name === null ? 'Somebody who did not say' : [f.name, f.level !== null && `level ${f.level}`, f.class].filter(Boolean).join(', ') });
    h('span', 'hr__s hr__w', top, { text: f.where ?? '' });
    h('span', 'hr__w', top, { text: clockTime(f.at) });
    let state = f.state;
    const pick = select(FEEDBACK_STATES.map((id) => ({ id, label: STATE_TEXT[id] })), state, (v) => {
      const next = v as FeedbackState;
      pick.disabled = true;
      desk.api.feedbackState(f.id, next).then(() => { state = next; }, (err: unknown) => { pick.value = state; tell(failure(err).message, 'bad'); }).finally(() => { pick.disabled = false; });
    });
    pick.setAttribute('aria-label', 'State');
    top.append(pick);
    p('fbk__t', li, f.text);
    if (!f.context) return;
    const det = h('details', 'hr', li);
    h('summary', '', det, { text: 'What went along' });
    h('pre', 'raw', det, { text: pretty(f.context), tabindex: 0 });
  }, 'Nobody has written anything yet.');
  return { open() { list.reload(); } };
}

/** Who gave what to whom. Something handed to another character of the same account is said, and so is a lot for nothing. */
export function createTradesTab(desk: Desk, mount: HTMLElement): RecordTab {
  const head = div('tabh', mount);
  h('h2', 'sec', head, { text: 'What players have given each other' });
  h('span', 'hr__w', head, { text: 'Worth is what a merchant would pay for all of it.' });
  const half = (into: HTMLElement, x: TradedHalf): void => {
    const el = div('trd__h', into);
    div('trd__n', el, `${x.name}, level ${x.level}, gave`);
    for (const i of x.items) div(`trd__i is-${i.rarity}`, el, `${i.name} (${i.rarity}, item level ${i.ilvl})`).title = i.uid;
    for (const [id, n] of Object.entries(x.goods)) div('trd__i', el, `${n} ${GOODS[id]?.name ?? id}`);
    if (x.coins > 0) div('trd__i', el, coinText(x.coins));
    div('hr__w', el, x.worth > 0 ? `Worth ${coinText(x.worth)}` : 'Nothing');
  };
  const list = pages<TradeRecord>(mount, (before) => desk.api.trades({ limit: PAGE, ...(before ? { before } : {}) }), (t) => t.at, (t, li) => {
    const top = div('fbk', li);
    h('span', 'fbk__n', top, { text: `${t.a.name} and ${t.b.name}` });
    if (t.own) h('span', 'st', top, { text: 'One account' });
    if (isLopsided(t.a.worth, t.b.worth) || isLopsided(t.b.worth, t.a.worth)) h('span', 'st is-rejected', top, { text: 'A lot for nothing' });
    h('span', 'hr__s hr__w', top, { text: t.zone });
    h('span', 'hr__w', top, { text: clockTime(t.at) });
    const both = div('trd', li);
    half(both, t.a); half(both, t.b);
  }, 'Nobody has traded yet.');
  return { open() { list.reload(); } };
}

export function createTelemetryTab(desk: Desk, mount: HTMLElement): RecordTab {
  const head = div('tabh', mount), body = div('tele', mount);
  h('h2', 'sec', head, { text: 'What the DM sees' });
  const when = h('span', 'hr__w', head);
  const table = (title: string, heads: readonly string[], rows: readonly (readonly (string | number)[])[], none: string) => {
    const s = h('section', '', body);
    h('h3', 'de__h', s, { text: title });
    if (!rows.length) { p('none', s, none); return; }
    const t = h('table', 'tb', div('scroll', s)), hr = h('tr', '', h('thead', '', t)), b = h('tbody', '', t);
    for (const x of heads) h('th', '', hr, { scope: 'col', text: x });
    for (const r of rows) { const tr = h('tr', '', b); r.forEach((v, i) => h(i ? 'td' : 'th', '', tr, { text: typeof v === 'number' ? String(Math.round(v * 100) / 100) : v, ...(i ? {} : { scope: 'row' }) })); }
  };
  return {
    open() {
      body.replaceChildren(); when.textContent = '';
      p('none', body, 'Loading…');
      desk.api.telemetry().then(({ snapshot: s }) => {
        body.replaceChildren();
        when.textContent = `Day ${Math.floor(s.gameDay) + 1}, taken ${ago(s.takenAt, Date.now())}`;
        const tiles = div('tiles', body), pct = (v: number) => `${Math.round(v * 100)}%`;
        for (const [k, v] of [['Online', s.population.online], ['Played today', s.population.active24h], ['Played this week', s.population.active7d], ['Average level', s.population.avgLevel.toFixed(1)], ['Enemies killed', s.combat.kills], ['Deaths', s.combat.deaths], ['Wipe rate', pct(s.combat.wipeRate)], ['Hard fights won', pct(s.combat.clearRate)], ['Played as', topClass(s.population.byClass)], ['Bosses killed', s.combat.bossKills], ['Strongholds razed', s.combat.strongholdsRazed], ['Quests finished', `${s.quests.completed} of ${s.quests.accepted}`]] as const) { const t = div('tile', tiles); div('tile__v', t, String(v)); div('tile__k', t, k); }
        table('Places', ['Place', 'Held by', 'Size', 'Stronghold', 'Pressure', 'Time players spent there'], s.nodes.map((n) => [n.name, { ai: 'Enemy', player: 'Players', neutral: 'Contested' }[n.owner], n.ruined ? 'Ruins' : TIER_NAMES[n.tier] ?? n.tier, n.stronghold ? STRONGHOLD_NAMES[n.stronghold] ?? n.stronghold : 'None', n.pressure, `${Math.round(n.traffic)} min`]), 'None.');
        table('Sieges', ['Town', 'State', 'Meter', 'Days', 'Intensity'], [...s.sieges.active.map((x) => [placeName(x.node), x.stage, x.meter, x.days, x.intensity]), ...s.sieges.recent.map((x) => [placeName(x.node), `Ended on day ${Math.floor(x.endedDay) + 1}: ${x.outcome}`, x.finalMeter, '', ''])], 'None running, none recently.');
        table('What the DM remembers', ['Day', 'Tension', 'Summary', 'Decision', 'Your note', 'Outcome'], s.history.map((x) => [Math.floor(x.day) + 1, x.tension, x.summary, x.status, x.note ?? '', x.outcome ?? '']), 'Nothing yet.');
        const raw = h('details', 'hr', body);
        h('summary', '', raw, { text: 'The whole snapshot as JSON' });
        h('pre', 'raw', raw, { text: pretty(s), tabindex: 0 });
      }, (err: unknown) => { body.replaceChildren(); p('none is-bad', body, failure(err).status === 404 ? 'There is no snapshot yet. The first one is taken when the DM is asked.' : failure(err).message); });
    },
  };
}
