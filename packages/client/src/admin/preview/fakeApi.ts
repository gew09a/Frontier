import { initialNodeStates, NODE_IDS, NODES, RUIN_RECLAIM_XP, STRONGHOLD_NAMES, TIER_XP, tierCap, xpRate, type NodeId, type NodeStates, type WireNode, type WireSiege } from '@frontier/shared';
import type { AdminOverview, AuditEntry, DiffEntry, DirectiveRecord, DmStatus } from '@frontier/shared/admin';
import { checkGuardrails, dmDirectiveSchema, trimDirective, type DMDirective, type GuardrailContext, type Violation, type WorldTelemetrySnapshot } from '@frontier/shared/dm';

/** The admin API inside the page, for looking at the dashboard without a server. Only the preview loads this; Zod never reaches the real page. */
export const FAKE_TOKEN = 'preview-token';
const MIN = 60_000;
const now = () => Date.now();
const iso = (ago: number) => new Date(now() - ago).toISOString();

export interface FakeWorld { states: NodeStates; day: number; sieges: WireSiege[]; pending: DirectiveRecord[]; closed: DirectiveRecord[]; audit: AuditEntry[]; down: boolean; online: number }

export function createFakeWorld(): FakeWorld {
  const states = initialNodeStates();
  Object.assign(states.dawnhold, { tier: 2, xp: 1400 }); Object.assign(states.millbrook, { tier: 1, xp: 700 }); Object.assign(states.amberfield, { tier: 1, xp: 460 });
  Object.assign(states.stonewake, { tier: 2, xp: 900, pressure: 62 }); Object.assign(states.highmoor, { tier: 1, xp: 500, pressure: 34 }); Object.assign(states.broken_spire, { stronghold: 2, strongholdGrowth: 30 });
  return { states, day: 11.4, sieges: [], pending: [], closed: [], audit: [], down: false, online: 7 };
}

export const wireNode = (s: NodeStates, id: NodeId): WireNode => {
  const n = s[id], cap = tierCap(s, id);
  return { id, owner: n.owner, tier: n.tier, xp: n.xp, need: n.ruined ? RUIN_RECLAIM_XP : n.tier >= 4 ? 0 : TIER_XP[n.tier]!, stronghold: n.stronghold, growth: n.strongholdGrowth, pressure: n.pressure, ruined: n.ruined, cap: cap.cap, capBy: cap.by, rate: xpRate(s, id), damage: 0 };
};
const context = (w: FakeWorld): GuardrailContext => ({ gameDay: w.day, states: w.states, activePlayers: w.online, wipeRate: 0.2, activeSieges: w.sieges.map((s) => ({ node: s.node, intensity: s.intensity })), recentSieges: [], worldBossAlive: false, avgLevel: 5.4, affixedNodes: [], lastBossDay: null });

export function fakeDiff(w: FakeWorld, d: DMDirective, violations: readonly Violation[]): DiffEntry[] {
  const out: DiffEntry[] = [], bad = new Set(violations.map((v) => v.index));
  d.actions.forEach((a, action) => {
    if (bad.has(action)) return;
    const add = (path: string, from: DiffEntry['from'], to: DiffEntry['to'], text: string) => out.push({ path, from, to, text, action });
    const at = 'node' in a ? a.node : a.to, n = w.states[at], name = NODES[at].name;
    switch (a.type) {
      case 'move_forces': add(`nodes.${at}.pressure`, Math.round(n.pressure), Math.round(Math.min(100, n.pressure + a.strength * 12)), `${name}: enemy pressure rises`); break;
      case 'build_stronghold': add(`nodes.${at}.owner`, n.owner, 'ai', `${name}: becomes enemy ground`); add(`nodes.${at}.stronghold`, 0, 1, `${name}: the enemy raises an Outpost`); break;
      case 'upgrade_stronghold': add(`nodes.${at}.stronghold`, n.stronghold, n.stronghold + 1, `${name}: the ${STRONGHOLD_NAMES[n.stronghold]} becomes a ${STRONGHOLD_NAMES[n.stronghold + 1]}`); break;
      case 'declare_siege': add(`sieges.${at}`, null, { intensity: a.intensity, stage: 'buildup' }, `${name}: a siege of intensity ${a.intensity} begins, seven days long`); break;
      case 'escalate_siege': add(`sieges.${at}.intensity`, 1, 2, `${name}: the siege grows more intense`); break;
      case 'spawn_siege_quest': add(`quests.${at}`, null, a.title, `${name}: the elder offers “${a.title}”`); break;
      case 'spawn_world_boss': add(`bosses.${at}`, null, a.name, `${name}: the world boss “${a.name}” appears`); break;
      case 'set_mob_affix': add(`modifiers.affix:${at}`, null, { affix: a.affix, days: a.days }, `${name}: enemies become ${a.affix}`); break;
      case 'set_loot_modifier': add(`modifiers.loot:${at}`, null, { rarityBonus: a.rarityBonus, days: a.days }, `${name}: better items drop more often`); break;
      case 'publish_rumor': add(`rumors.${at}`, null, a.text, `${name}: a rumor spreads: “${a.text}”`); break;
    }
  });
  return out;
}

let serial = 0;
export function propose(w: FakeWorld, original: DMDirective, o: Partial<DirectiveRecord> = {}): DirectiveRecord {
  const { directive, removed } = trimDirective(original, context(w));
  const r: DirectiveRecord = { id: `d${++serial}`, createdAt: iso(0), gameDay: w.day, provider: 'mock', model: null, trigger: 'manual', status: 'PENDING_APPROVAL', revision: 1, directive, original, trimmed: removed, violations: [], diff: [], snapshotId: 's1', decidedBy: null, decidedAt: null, note: null, ...o };
  w.pending.unshift(r);
  return r;
}
const fresh = (w: FakeWorld, r: DirectiveRecord): DirectiveRecord => { if (r.status !== 'PENDING_APPROVAL') return r; const violations = checkGuardrails(r.directive, context(w)); return { ...r, violations, diff: fakeDiff(w, r.directive, violations) }; };

function overview(w: FakeWorld): AdminOverview {
  const names = ['Wren', 'Isolde', 'Brakka', 'Tamsin', 'Oskar', 'Ylva', 'Rowan'];
  return {
    serverTime: iso(0), day: w.day, daysPerRealHour: 1, tick: { mean: 3.1, p95: 6.4 }, nodes: NODE_IDS.map((id) => wireNode(w.states, id)), sieges: w.sieges, db: true,
    online: names.slice(0, w.online).map((name, i) => ({ id: i, name, classId: (['warrior', 'mage', 'ranger'] as const)[i % 3]!, level: 3 + i, node: NODE_IDS[(i * 2) % NODE_IDS.length]! })),
    modifiers: [{ id: 'm', node: null, kind: 'counter_offensive', label: 'Counter-Offensive', untilDay: w.day + 1.2 }],
  };
}
const status = (w: FakeWorld): DmStatus => ({
  providers: [{ id: 'mock', available: true, model: null, reason: null }, { id: 'openai', available: false, model: null, reason: 'OPENAI_API_KEY is not set on the server.' }], defaultProvider: 'mock',
  schedule: { enabled: true, everyDays: 2, nextAtDay: w.day + 0.7, nextAt: iso(-42 * MIN) }, running: false, lastError: null, pending: w.pending.length,
});
function telemetry(w: FakeWorld): WorldTelemetrySnapshot {
  return {
    version: 1, takenAt: iso(4 * MIN), gameDay: w.day, population: { online: w.online, active24h: 23, active7d: 61, avgLevel: 5.4, byClass: { warrior: 20, mage: 18, ranger: 23 } },
    nodes: NODE_IDS.map((id) => ({ id, name: NODES[id].name, kind: NODES[id].kind, owner: w.states[id].owner, tier: w.states[id].tier, xp: w.states[id].xp, stronghold: w.states[id].stronghold, pressure: w.states[id].pressure, ruined: w.states[id].ruined, neighbors: [], traffic: id === 'stonewake' ? 340 : 60 })),
    combat: { kills: 812, deaths: 74, wipeRate: 0.21, clearRate: 0.68, bossKills: 2, strongholdsRazed: 1 }, quests: { accepted: 143, completed: 119, byKind: { cull: 80, supply: 39 } },
    sieges: { active: [], recent: [{ node: 'highmoor', outcome: 'victory', endedDay: 7.2, finalMeter: 34 }] },
    history: w.closed.map((r) => ({ day: r.gameDay, tension: r.directive.tension, summary: r.directive.summary, status: r.status, outcome: r.status === 'APPROVED' ? 'Players razed the Outpost after two days.' : null, note: r.note })),
  };
}

class Refusal extends Error { constructor(readonly status: number, readonly code: string, message: string, readonly more: object = {}) { super(message); } }

/** Answers one request the way the server does. */
function answer(w: FakeWorld, method: string, path: string, q: URLSearchParams, body: Record<string, unknown>): unknown {
  const find = (id: string) => { const r = [...w.pending, ...w.closed].find((x) => x.id === id); if (!r) throw new Refusal(404, 'not_found', 'There is no such directive.'); return r; };
  const put = (r: DirectiveRecord) => { w.pending = w.pending.map((x) => (x.id === r.id ? r : x)); return fresh(w, r); };
  const decide = (r: DirectiveRecord) => { w.pending = w.pending.filter((x) => x.id !== r.id); w.closed.unshift(r); w.audit.unshift({ id: `a${++serial}`, at: iso(0), actor: 'admin', action: `directive.${r.status.toLowerCase()}`, target: r.id, before: 'PENDING_APPROVAL', after: r.status }); return r; };
  const current = (r: DirectiveRecord) => {
    if (r.status !== 'PENDING_APPROVAL') throw new Refusal(409, 'not_pending', 'This directive has already been decided.', { record: r });
    if (r.revision !== body.revision) throw new Refusal(409, 'stale', 'Somebody has edited this directive.', { record: fresh(w, r) });
  };
  const parse = (d: unknown): DMDirective => { const r = dmDirectiveSchema.safeParse(d); if (!r.success) throw new Refusal(422, 'invalid', 'This directive is not valid.', { issues: r.error.issues.map((i) => ({ path: i.path, message: i.message })) }); return r.data; };
  const m = /^\/directives\/([^/]+)(?:\/(\w+))?$/.exec(path);
  if (path === '/overview') return overview(w);
  if (path === '/dm/status') return status(w);
  if (path === '/dm/run') return fresh(w, propose(w, { version: 1, tension: 'rising', summary: 'Whispers of a new warlord reach Millbrook, and the raiders near Highmoor grow bold.', reasoning: 'Players have had three quiet days. A rumor and faster enemies raise the stakes without a siege.', actions: [{ type: 'publish_rumor', node: 'millbrook', text: 'They say something is waking beneath the Spire.' }, { type: 'set_mob_affix', node: 'highmoor', affix: 'frenzied', days: 2 }] }));
  if (path === '/directives') {
    const s = q.get('status'), before = q.get('before'), limit = Number(q.get('limit') ?? 20);
    return { directives: [...w.pending, ...w.closed].filter((r) => (!s || r.status === s) && (!before || r.createdAt < before)).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, limit).map((r) => fresh(w, r)) };
  }
  if (m) {
    const r = find(m[1]!);
    if (!m[2] && method === 'GET') return fresh(w, r);
    if (m[2] === 'preview') { const d = parse(body.directive), violations = checkGuardrails(d, context(w)); return { violations, diff: fakeDiff(w, d, violations) }; }
    current(r);
    if (!m[2]) return put({ ...r, directive: parse(body.directive), revision: r.revision + 1 });
    const at = { decidedBy: 'admin', decidedAt: iso(0) };
    if (m[2] === 'reject') return decide({ ...fresh(w, r), ...at, status: 'REJECTED', note: String(body.reason) });
    const f = fresh(w, r);
    if (f.violations.length) throw new Refusal(422, 'violations', 'The guardrails do not allow this.', { violations: f.violations });
    for (const a of r.directive.actions) if (a.type === 'build_stronghold') Object.assign(w.states[a.node], { owner: 'ai', stronghold: 1 }); else if (a.type === 'upgrade_stronghold') w.states[a.node].stronghold++;
    return decide({ ...f, ...at, status: 'APPROVED', note: body.note ? String(body.note) : null });
  }
  if (path === '/telemetry/latest') return { id: 's1', snapshot: telemetry(w) };
  if (path === '/feedback') return { feedback: q.get('before') ? [] : [{ id: 'f1', at: iso(4 * MIN), kind: 'broken', name: 'Una', level: 3, class: 'mage', where: 'Briarvale, Larkwell, at 12 / -40', text: 'The gate stays shut.\n<b>Not bold</b> <img src=x onerror=alert(1)>', state: 'new', context: { quest: 'tale:welcome', ping: 48 } }, { id: 'f2', at: iso(90 * MIN), kind: 'like', name: null, level: null, class: null, where: null, text: 'The lake at dusk.', state: 'seen', context: null }] };
  if (path === '/trades') return { trades: q.get('before') ? [] : [
    { id: 't1', at: iso(3 * MIN), zone: 'briarvale', own: false, a: { character: 'a', name: 'Una', level: 9, items: [{ uid: 'u1', name: 'Fine Ash Staff of the Owl', rarity: 'rare', ilvl: 12 }], goods: { potion: 3 }, coins: 0, worth: 1184 }, b: { character: 'b', name: 'Rowan', level: 12, items: [], goods: {}, coins: 2350, worth: 2350 } },
    { id: 't2', at: iso(50 * MIN), zone: 'continent', own: true, a: { character: 'c', name: 'Isolde', level: 21, items: [{ uid: 'u2', name: 'Wardmail Hauberk', rarity: 'epic', ilvl: 24 }], goods: {}, coins: 0, worth: 7200 }, b: { character: 'd', name: 'Isa', level: 3, items: [], goods: {}, coins: 0, worth: 0 } }] };
  if (path === '/audit') return { entries: w.audit.filter((e) => !q.get('before') || e.at < q.get('before')!).slice(0, Number(q.get('limit') ?? 20)) };
  if (path === '/clock') { if (typeof body.advanceDays === 'number') w.day += body.advanceDays; return { ok: true }; }
  if (path.startsWith('/siege')) return { ok: true };
  throw new Refusal(404, 'not_found', 'There is no such thing.');
}

/** Takes the place of fetch for /api/admin and leaves everything else alone. */
export function installFakeApi(w: FakeWorld): void {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(String(input), location.href);
    if (!url.pathname.startsWith('/api/admin')) return real(input, init);
    await new Promise((r) => setTimeout(r, 60));
    if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
    if (w.down) throw new TypeError('Failed to fetch');
    const json = (status: number, v: unknown) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
    if (new Headers(init?.headers).get('authorization') !== `Bearer ${FAKE_TOKEN}`) return json(401, { error: { code: 'unauthorized', message: 'This needs the admin token.' } });
    try { return json(200, answer(w, init?.method ?? 'GET', url.pathname.slice('/api/admin'.length), url.searchParams, init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : {})); } catch (err) {
      if (err instanceof Refusal) return json(err.status, { error: { code: err.code, message: err.message, ...err.more } });
      return json(500, { error: { code: 'internal', message: String(err) } });
    }
  };
}
