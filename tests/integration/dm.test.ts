import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FRONTIER, SANDBOX, type NodeId } from '@frontier/shared';
import type { DirectiveRecord } from '@frontier/shared/admin';
import { worldTelemetrySchema, type DMAction, type DMDirective } from '@frontier/shared/dm';
import { beforeAll, describe, expect, it } from 'vitest';
import type { StartOptions } from '../../packages/server/src/server.ts';
import type { ApiAnswer } from '../bots/client.ts';
import { boot, cleanup, createDatabase, createHero, createProxy, play, sleep, sql, until, type TestServer } from './support.ts';

/** From a snapshot to a change of the world, and above all: no change without a person who said yes. */
let db: string;
beforeAll(async () => { db = await createDatabase('dm'); });

const TOKEN = 'a-token-for-tests-only-0123456789';
/** Time stands still in this world unless a test wants it to pass, so that every difference has a cause. */
const start = (over: StartOptions = {}, url = db): Promise<TestServer> => boot(url, { zones: [SANDBOX, FRONTIER], adminToken: TOKEN, dayMs: Infinity, ...over });
const call = (s: TestServer, method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown, token: string | undefined = TOKEN): Promise<ApiAnswer> => s.api.call(method, `/api/admin/${path}`, body, token);
const code = (a: ApiAnswer): string => `${a.status} ${a.body?.error?.code}`;
const propose = async (s: TestServer): Promise<DirectiveRecord> => {
  const a = await call(s, 'POST', 'dm/run', {});
  expect(a.status, JSON.stringify(a.body)).toBe(201);
  return a.body;
};
const directive = (...actions: DMAction[]): DMDirective => ({ version: 1, summary: 'Something for a test.', tension: 'rising', reasoning: 'Because a test wants it.', actions });
const RUMOR: DMAction = { type: 'publish_rumor', node: 'dawnhold', text: 'They say the elder dyes his beard.' };
const LOOT: DMAction = { type: 'set_loot_modifier', node: 'millbrook', rarityBonus: 0.05, days: 2 };
/** Straight into the database, before a server opens it. */
const settle = (url: string, node: NodeId, tier: number): Promise<unknown> => sql(url, "update nodes set owner = 'player', tier = $2, stronghold = 0 where id = $1", [node, tier]);

/** A fingerprint of everything the database knows about the world. Tables added later are in it without anyone thinking of it. */
async function fingerprint(url: string): Promise<Record<string, string>> {
  // The papers of the dungeon master itself, who logged in, and the sign of life of the server.
  const papers = ['schema_migrations', 'world_owner', 'telemetry_snapshots', 'dm_directives', 'admin_audit', 'accounts', 'sessions'];
  const tables = (await sql<{ name: string }>(url, `select table_name as name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> all($1::text[]) order by 1`, [papers])).map((t) => t.name);
  expect(tables).toEqual(expect.arrayContaining(['nodes', 'sieges', 'siege_quests', 'siege_contributions', 'pending_rewards', 'world_modifiers', 'world_history', 'rumors', 'characters', 'character_items', 'character_quests', 'world_state', 'world_counters']));
  const out: Record<string, string> = {};
  // Not a change of the world: that it was saved again, and how long it has been running.
  const noise = `'{updated_at,save_version,counter_batch,clock_ms,lease}'::text[]`;
  for (const t of tables) out[t] = (await sql(url, `select count(*) || ':' || coalesce(md5(string_agg((to_jsonb(t) - ${noise})::text, '|' order by (to_jsonb(t) - ${noise})::text)), '-') as print from "${t}" t`))[0]!.print;
  return out;
}
/** The same for the world in memory. */
const memory = (s: TestServer): string => { const w = s.world.living!; return JSON.stringify([w.day, w.dayMs, w.states, w.war.modifiers, w.war.sieges.map((x) => [x.record, x.quests, [...x.tally]]), w.war.unsaved.history]); };

describe('a proposal', () => {
  it('goes from snapshot to approval, and only then changes the world', async () => {
    const url = await createDatabase('dmflow');
    await (await start({}, url)).close();
    await settle(url, 'stonewake', 2);
    const s = await start({}, url);
    // A war in progress, so that there is something to leave alone.
    expect((await call(s, 'POST', 'siege', { node: 'stonewake', intensity: 1 })).status).toBe(200);
    const [before, live] = [await fingerprint(url), memory(s)];
    const same = async (after: string): Promise<void> => { await sleep(120); expect(await fingerprint(url), after).toEqual(before); expect(memory(s), after).toBe(live); };

    const first = await propose(s);
    expect(first).toMatchObject({ status: 'PENDING_APPROVAL', revision: 1, provider: 'mock', model: null, trigger: 'manual', violations: [], decidedBy: null, decidedAt: null });
    expect(first.diff.length).toBeGreaterThan(0);
    await same('a proposal');
    expect((await call(s, 'GET', `directives/${first.id}`)).body).toEqual(first);

    const wish = directive(LOOT, RUMOR, { type: 'build_stronghold', node: 'ashen_ford' });
    const seen = await call(s, 'POST', `directives/${first.id}/preview`, { directive: wish });
    expect(seen).toMatchObject({ status: 200, body: { violations: [] } });
    expect(seen.body.diff.map((x: any) => x.path)).toEqual(expect.arrayContaining(['nodes.ashen_ford.stronghold']));
    await same('a preview');
    const edited = await call(s, 'PUT', `directives/${first.id}`, { revision: 1, directive: wish });
    expect(edited).toMatchObject({ status: 200, body: { revision: 2, directive: wish, original: first.original, diff: seen.body.diff } });
    await same('an edit');
    expect(await call(s, 'POST', `directives/${first.id}/reject`, { revision: 2, reason: 'Not this week.' })).toMatchObject({ status: 200, body: { status: 'REJECTED', decidedBy: 'admin', note: 'Not this week.' } });
    await same('a rejection');

    const second = await propose(s);
    await call(s, 'PUT', `directives/${second.id}`, { revision: 1, directive: wish });
    const approved = await call(s, 'POST', `directives/${second.id}/approve`, { revision: 2, note: 'Nice.' });
    expect(approved).toMatchObject({ status: 200, body: { status: 'APPROVED', note: 'Nice.', violations: [], diff: seen.body.diff } });
    // Answered means stored, all of it.
    const after = await fingerprint(url);
    expect(Object.keys(after).filter((t) => after[t] !== before[t]).sort()).toEqual(['nodes', 'rumors', 'world_modifiers']);
    expect((await sql(url, "select owner, stronghold from nodes where id = 'ashen_ford'"))[0]).toEqual({ owner: 'ai', stronghold: 1 });
    expect(await sql(url, 'select directive_id, node, text from rumors')).toEqual([{ directive_id: second.id, node: 'dawnhold', text: RUMOR.type === 'publish_rumor' ? RUMOR.text : '' }]);
    expect((await call(s, 'GET', `directives/${second.id}`)).body).toEqual(approved.body);
    expect((await sql(url, 'select status, summary, decided_by, note from dm_history order by decided_at')).map((h) => [h.status, h.note])).toEqual([['REJECTED', 'Not this week.'], ['APPROVED', 'Nice.']]);

    const { entries } = (await call(s, 'GET', 'audit')).body;
    expect(entries.map((e: any) => [e.action, e.target])).toEqual([
      ['directive.approve', second.id], ['directive.edit', second.id], ['dm.run', second.id], ['directive.reject', first.id], ['directive.edit', first.id], ['dm.run', first.id], ['siege.declare', 'stonewake'],
    ]);
    expect(entries[0]).toMatchObject({ actor: 'admin', before: { status: 'PENDING_APPROVAL' }, after: { status: 'APPROVED', changes: expect.arrayContaining([expect.stringContaining('Ashen Ford')]) } });
  });

  it('remembers what came of a siege it declared', async () => {
    const url = await createDatabase('dmsiege');
    await (await start({}, url)).close();
    await settle(url, 'stonewake', 1);
    const s = await start({}, url);
    const d = await propose(s);
    const war = directive({ type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'It is time.' }, { type: 'spawn_siege_quest', node: 'stonewake', template: 'supply', title: 'Bread for the Wall', flavor: 'They are hungry.' });
    expect((await call(s, 'PUT', `directives/${d.id}`, { revision: 1, directive: war })).body.violations).toEqual([]);
    expect((await call(s, 'POST', `directives/${d.id}/approve`, { revision: 2, note: 'Good, but nothing bigger than this.' })).status).toBe(200);
    const [siege] = await sql(url, 'select id, declared_by from sieges');
    expect(siege!.declared_by).toBe(`dm:${d.id}`);
    expect(await sql(url, "select def ->> 'name' as name from siege_quests where source = 'dm'")).toEqual([{ name: 'Bread for the Wall' }]);
    const memoryOf = async (): Promise<any> => { await propose(s); return (await call(s, 'GET', 'telemetry/latest')).body.snapshot; };
    const during = await memoryOf();
    expect(during.sieges.active).toMatchObject([{ node: 'stonewake', stage: 'buildup', intensity: 1 }]);
    expect(during.history).toMatchObject([{ status: 'APPROVED', summary: 'Something for a test.', outcome: 'Siege of Stonewake: still going on (buildup, meter 0).', note: 'Good, but nothing bigger than this.' }]);
    await call(s, 'POST', `siege/${siege!.id}/end`, { outcome: 'victory' });
    const after = await memoryOf();
    expect(after.history[0].outcome).toMatch(/^Siege of Stonewake: the players won/);
    expect(after.sieges).toMatchObject({ active: [], recent: [{ node: 'stonewake', outcome: 'victory' }] });
    // And it does not start the next one right away.
    expect((await call(s, 'GET', 'directives?status=PENDING_APPROVAL')).body.directives[0].directive.tension).not.toBe('climax');
  });

  it('knows what is in force, when the last boss came, and how the hard fights went', async () => {
    const url = await createDatabase('dmeffects');
    await (await start({}, url)).close();
    await sql(url, "update nodes set stronghold_growth = 100 where id = 'broken_spire'");
    const s = await start({}, url);
    const d = await propose(s);
    // Three players in the last day, or no boss comes.
    for (let i = 0; i < 3; i++) await sql(url, "insert into active_characters select date_trunc('hour', now(), 'UTC'), id from characters where id = $1", [(await createHero(s.api)).character.id]);
    const hour = "date_trunc('hour', now(), 'UTC')";
    await sql(url, `insert into world_counters (hour, counter, detail, value) values (${hour}, 'kills', 'normal', 50), (${hour}, 'kills', 'elite', 2), (${hour}, 'kills', 'champion', 1), (${hour}, 'fights_lost', 'champion', 1)`);
    const wish = directive({ type: 'spawn_world_boss', node: 'grimwatch', name: 'Old Marrow' }, { type: 'set_mob_affix', node: 'stonewake', affix: 'armored', days: 2 }, LOOT);
    expect((await call(s, 'PUT', `directives/${d.id}`, { revision: 1, directive: wish })).body.violations).toEqual([]);
    expect((await call(s, 'POST', `directives/${d.id}/approve`, { revision: 2 })).status).toBe(200);
    const next = await propose(s), { snapshot } = (await call(s, 'GET', 'telemetry/latest')).body;
    expect(snapshot.combat).toMatchObject({ kills: 53, clearRate: 0.75 });
    expect(snapshot.lastBossDay).toBe(0);
    expect(snapshot.effects).toEqual(expect.arrayContaining([{ node: 'stonewake', kind: 'affix', affix: 'armored', daysLeft: 2 }, { node: 'millbrook', kind: 'loot', affix: null, daysLeft: 2 }]));
    expect(snapshot.nodes.find((n: any) => n.id === 'broken_spire').growth).toBe(100);
    // And the next proposal respects all of that.
    expect(next.trimmed).toEqual([]);
    const again = await call(s, 'POST', `directives/${next.id}/preview`, { directive: directive({ type: 'spawn_world_boss', node: 'ashen_ford', name: 'Older Marrow' }) });
    expect(again.body.violations.map((v: any) => v.rule)).toEqual(expect.arrayContaining(['breathing_room']));
  });

  it('is trimmed to what is possible, replaces the one that is waiting, and is listed page by page', async () => {
    const s = await start();
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.unshift((await propose(s)).id);
    const page = async (query: string): Promise<DirectiveRecord[]> => (await call(s, 'GET', `directives${query}`)).body.directives;
    expect((await page('')).map((d) => [d.id, d.status])).toEqual(ids.map((id, i) => [id, i === 0 ? 'PENDING_APPROVAL' : 'SUPERSEDED']));
    expect((await page('?status=PENDING_APPROVAL')).map((d) => d.id)).toEqual([ids[0]]);
    const top = await page('?limit=2'), next = await page(`?limit=2&before=${encodeURIComponent(top[1]!.createdAt)}`);
    expect([...top, ...next].map((d) => d.id)).toEqual(ids.slice(0, 4));
    for (const q of ['?limit=0', '?limit=many', '?before=yesterday', '?status=MAYBE']) expect(code(await call(s, 'GET', `directives${q}`)), q).toBe('400 invalid');
    expect((await call(s, 'GET', 'dm/status')).body).toEqual({
      providers: [{ id: 'openai', available: false, model: 'gpt-6.3-astra', reason: expect.stringContaining('OPENAI_API_KEY') }, { id: 'mock', available: true, model: null, reason: null }],
      defaultProvider: 'mock', schedule: { enabled: false, everyDays: 0, nextAtDay: null, nextAt: null }, running: false, lastError: null, pending: 1,
    });
  });
});

describe('an approval that must not happen', () => {
  it('needs the right revision, a pending directive, and a world that still fits', async () => {
    const url = await createDatabase('dmrefuse');
    await (await start({}, url)).close();
    await settle(url, 'stonewake', 1);
    const s = await start({}, url);
    const { id } = await propose(s);
    const at = (what: string, body: unknown): Promise<ApiAnswer> => call(s, 'POST', `directives/${id}/${what}`, body);
    const put = (revision: number, d: unknown): Promise<ApiAnswer> => call(s, 'PUT', `directives/${id}`, { revision, directive: d });

    const war = directive({ type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'It is time.' });
    expect((await put(1, war)).status).toBe(200);
    for (const a of [await put(1, war), await at('approve', { revision: 1 }), await at('reject', { revision: 1, reason: '' })]) {
      expect(code(a)).toBe('409 stale');
      expect(a.body.error.record).toMatchObject({ id, revision: 2, status: 'PENDING_APPROVAL' });
    }
    // Every problem, by its place in the directive.
    const broken = { ...war, tension: 'panic', actions: [{ type: 'declare_siege', node: 'atlantis', intensity: 9, reason: 'x' }] };
    for (const a of [await put(2, broken), await at('preview', { directive: broken })]) {
      expect(code(a)).toBe('422 invalid');
      expect(a.body.error.issues.map((i: any) => i.path)).toEqual([['tension'], ['actions', 0, 'node'], ['actions', 0, 'intensity']]);
    }
    expect(code(await put(2, { ...war, extra: 1 }))).toBe('422 invalid');

    // The world moves on: somebody else has started that war in the meantime.
    const before = await call(s, 'GET', `directives/${id}`);
    expect(before.body.violations).toEqual([]);
    await call(s, 'POST', 'siege', { node: 'stonewake', intensity: 1 });
    expect((await call(s, 'GET', `directives/${id}`)).body).toMatchObject({ status: 'PENDING_APPROVAL', violations: [{ index: 0, rule: 'already_sieged' }], diff: [] });
    const live = memory(s), print = await fingerprint(url);
    const refused = await at('approve', { revision: 2 });
    expect(code(refused)).toBe('422 violations');
    expect(refused.body.error.violations).toMatchObject([{ index: 0, action: 'declare_siege', rule: 'already_sieged' }]);
    await sleep(120);
    expect(memory(s)).toBe(live);
    expect(await fingerprint(url)).toEqual(print);
    // Saved with violations all the same: a person may still be working on it.
    expect(await put(2, directive({ type: 'build_stronghold', node: 'grimwatch' }, { type: 'build_stronghold', node: 'ashen_ford' }))).toMatchObject({ status: 200, body: { revision: 3, violations: [{ index: 1, rule: 'one_stronghold' }] } });

    expect((await at('reject', { revision: 3, reason: 'No.' })).status).toBe(200);
    for (const a of [await at('approve', { revision: 3 }), await at('reject', { revision: 3, reason: '' }), await put(3, war)]) {
      expect(code(a)).toBe('409 not_pending');
      expect(a.body.error.record.status).toBe('REJECTED');
    }
    for (const path of ['directives/nope', 'directives/00000000-0000-4000-8000-000000000000']) expect(code(await call(s, 'GET', path))).toBe('404 not_found');
    expect((await call(s, 'GET', 'audit?limit=100')).body.entries.find((e: any) => e.action === 'directive.approve')).toMatchObject({ target: id, after: { refused: expect.stringContaining('already under siege') } });
  });

  it('two people pressing approve at once: it happens once', async () => {
    const s = await start();
    const { id } = await propose(s);
    await call(s, 'PUT', `directives/${id}`, { revision: 1, directive: directive(LOOT, RUMOR) });
    const answers = await Promise.all(Array.from({ length: 6 }, () => call(s, 'POST', `directives/${id}/approve`, { revision: 2 })));
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409, 409, 409, 409, 409]);
    expect(await sql(db, 'select id from rumors where directive_id = $1', [id])).toHaveLength(1);
    expect((await sql(db, "select 1 from admin_audit where action = 'directive.approve' and target = $1", [id]))).toHaveLength(1);
  });

  it('nobody gets anywhere without the token', async () => {
    const s = await start();
    const { id } = await propose(s);
    for (const [method, path] of [['GET', 'dm/status'], ['POST', 'dm/run'], ['GET', 'directives'], ['GET', `directives/${id}`], ['PUT', `directives/${id}`], ['POST', `directives/${id}/preview`], ['POST', `directives/${id}/approve`], ['POST', `directives/${id}/reject`], ['GET', 'telemetry/latest'], ['GET', 'audit']] as const) {
      expect(code(await call(s, method, path, method === 'GET' ? undefined : {}, 'wrong')), path).toBe('401 unauthorized');
    }
  });
});

describe('approved and stored in one piece', () => {
  it('whatever the connection does: world, directive, rumors and audit arrive together', async () => {
    const url = await createDatabase('dmstorm');
    await (await start({}, url)).close();
    const proxy = await createProxy(url);
    const s = await start({ databaseUrl: proxy.url, dayMs: 1e9 }, proxy.url);
    let torn = 0, looks = 0, watching = true;
    const look = async (): Promise<{ approved: number; loot: boolean; rumors: number; audits: number }> => (await sql(url, `select (select count(*)::int from dm_directives where status = 'APPROVED') as approved, exists (select 1 from world_modifiers where payload ->> 'rarityBonus' = '0.05') as loot,
      (select count(*)::int from rumors) as rumors, (select count(*)::int from admin_audit where action = 'directive.approve' and ok) as audits`))[0] as any;
    const watcher = (async () => { while (watching) { const v = await look(); looks++; if (v.rumors !== v.approved || v.audits !== v.approved || (v.approved > 0) !== v.loot) torn++; } })();
    let approved = 0;
    for (let round = 0; round < 12; round++) {
      await until('a proposal', async () => (await call(s, 'POST', 'dm/run', {})).status === 201, 20_000);
      const d: DirectiveRecord = (await call(s, 'GET', 'directives?limit=1')).body.directives[0];
      await call(s, 'PUT', `directives/${d.id}`, { revision: 1, directive: directive(LOOT, { type: 'publish_rumor', node: 'dawnhold', text: `Rumor number ${round}.` }) });
      const answer = call(s, 'POST', `directives/${d.id}/approve`, { revision: 2 });
      // Busy machines need longer to get there, so the cuts are spread out, and the last one comes after the answer.
      if (round === 11) await answer; else await sleep(round * 14);
      await proxy.cut(round % 3 === 2 ? 'silent' : 'refuse');
      await sleep(30);
      await proxy.restore();
      const first = await answer;
      // Unclear is allowed, doing it twice is not. Asking again shows what became of it.
      let now: DirectiveRecord | undefined;
      await until('an answer', async () => { const a = await call(s, 'GET', `directives/${d.id}`); if (a.status === 200) now = a.body; return a.status === 200; }, 20_000);
      if (first.status === 200) expect(now!.status).toBe('APPROVED');
      if (now!.status === 'APPROVED') approved++;
    }
    await until('everything to be stored', async () => (await look()).approved === approved, 20_000);
    watching = false;
    await watcher;
    expect(approved).toBeGreaterThan(0);
    expect(await look()).toEqual({ approved, loot: true, rumors: approved, audits: approved });
    expect(torn).toBe(0);
    console.log(`12 approvals with the connection cut around them: ${approved} stored completely, ${12 - approved} never started; ${looks} looks at the database, 0 of them at half a change`);
  }, 180_000);
});

describe('what the dungeon master sees', () => {
  it('is up to date and says nothing about who the players are', async () => {
    const url = await createDatabase('dmeyes');
    const s = await start({ flushCountersMs: 60_000 }, url);
    const hero = await createHero(s.api, 'mage'), b = await play(s.url, hero);
    b.send({ t: 'chat', text: 'my secret plan is to buy a boat' });
    b.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: 150 } });
    await b.waitFor('enemies', () => [...b.entities.values()].some((e) => e.k === 'enemy' && e.st !== 'dead'));
    b.send({ t: 'dev', cmd: { k: 'kill', id: [...b.entities.values()].find((e) => e.k === 'enemy' && e.st !== 'dead')!.id } });
    await b.waitFor('a kill', () => b.events.some((e) => e.e === 'xp'));
    // Neither the counters nor who is online have been stored by themselves yet.
    await propose(s);
    const { id, snapshot } = (await call(s, 'GET', 'telemetry/latest')).body;
    expect(worldTelemetrySchema.parse(snapshot)).toEqual(snapshot);
    expect(snapshot).toMatchObject({ population: { online: 1, active24h: 1, active7d: 1, byClass: { mage: 1 } }, combat: { kills: 1, deaths: 0, wipeRate: 0 } });
    expect(snapshot.nodes).toHaveLength(9);
    const [account] = await sql(url, 'select username, id from accounts'), text = JSON.stringify(snapshot).toLowerCase();
    for (const secret of [hero.character.name, hero.character.id, account!.username, account!.id, hero.token, 'secret plan', 'boat']) expect(text, secret).not.toContain(String(secret).toLowerCase());
    expect(await sql(url, 'select id, day, active_24h, wipe_rate, active_sieges from telemetry_snapshots')).toEqual([{ id, day: 0, active_24h: 1, wipe_rate: 0, active_sieges: 0 }]);
    // Who is online and where is for the game master alone.
    const overview = (await call(s, 'GET', 'overview')).body;
    expect(overview.online).toEqual([{ id: b.id, name: hero.character.name, classId: 'mage', level: 1, node: expect.anything() }]);
  });
});

describe('a live model', () => {
  it('is asked over HTTP; its key stays on the server, and its failures are told in words', async () => {
    const KEY = 'sk-test-must-stay-secret-987654';
    const wish = directive(RUMOR, { type: 'declare_siege', node: 'dawnhold', intensity: 3, reason: 'Because it hopes to get away with it.' });
    let mode: 'ok' | 'slow' | 'unknown model' = 'ok', asked = 0;
    const api = createServer((req, res) => {
      asked++;
      req.resume().on('end', () => {
        const reply = (status: number, body: unknown): void => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
        if (mode === 'unknown model') return reply(404, { error: { code: 'model_not_found', message: `No such model. Key: ${KEY}` } });
        setTimeout(() => reply(200, { status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(wish) }] }] }), mode === 'slow' ? 700 : 0);
      });
    });
    await new Promise<void>((resolve) => { api.listen(0, '127.0.0.1', resolve); });
    cleanup(() => { api.closeAllConnections(); api.close(); });
    const s = await start({ dm: { openAiKey: KEY, openAiModel: 'test-model', openAiBaseUrl: `http://127.0.0.1:${(api.address() as AddressInfo).port}` } });

    const d = await propose(s);
    // What it is not allowed to do is gone, and the game master can see what that was.
    expect(d).toMatchObject({ provider: 'openai', model: 'test-model', directive: directive(RUMOR), original: wish, violations: [] });
    expect(d.trimmed.map((v) => [v.index, v.action])).toEqual(expect.arrayContaining([[1, 'declare_siege']]));

    mode = 'slow';
    const slow = call(s, 'POST', 'dm/run', {});
    await until('it to be working', async () => (await call(s, 'GET', 'dm/status')).body.running);
    expect(code(await call(s, 'POST', 'dm/run', { provider: 'mock' }))).toBe('409 busy');
    expect(s.stats().duration.p95).toBeLessThan(25);
    expect((await slow).status).toBe(201);

    mode = 'unknown model';
    const failed = await call(s, 'POST', 'dm/run', { provider: 'openai' });
    expect(code(failed)).toBe('502 provider_failed');
    expect(failed.body.error.message).toMatch(/test-model.*OPENAI_MODEL/);
    const status = (await call(s, 'GET', 'dm/status')).body;
    expect(status).toMatchObject({ defaultProvider: 'openai', running: false, pending: 1, lastError: { message: failed.body.error.message } });
    // The built-in one still works, and clears the error.
    expect((await call(s, 'POST', 'dm/run', { provider: 'mock' })).body.provider).toBe('mock');
    expect((await call(s, 'GET', 'dm/status')).body.lastError).toBeNull();
    expect(asked).toBe(3);

    const everything = JSON.stringify([d, failed.body, status, (await call(s, 'GET', 'audit?limit=100')).body, (await call(s, 'GET', 'overview')).body, s.logs]);
    expect(everything).not.toContain(KEY);
    expect(everything).not.toContain('sk-');
  });
});

describe('by itself', () => {
  it('proposes every so many game days, never more than proposes, and a restart does not confuse it', async () => {
    const url = await createDatabase('dmclock');
    // One game day per 100 ms.
    const s = await start({ dayMs: 100, dm: { everyDays: 30 } }, url);
    const rows = (): Promise<any[]> => sql(url, 'select id, day, trigger, status from dm_directives order by created_at');
    await until('two proposals', async () => (await rows()).length >= 2, 30_000);
    await s.close();
    const before = await rows();
    expect(before.every((d) => d.trigger === 'schedule')).toBe(true);
    expect(before[0].day).toBeGreaterThanOrEqual(30);
    for (const [i, d] of before.entries()) if (i > 0) expect(d.day - before[i - 1].day).toBeGreaterThanOrEqual(30);
    expect(before.map((d) => d.status)).toEqual([...Array(before.length - 1).fill('SUPERSEDED'), 'PENDING_APPROVAL']);
    expect(await sql(url, 'select 1 from rumors union all select 1 from world_modifiers')).toEqual([]);

    // Time stands still now. The next one is due 30 days after the last, not 30 days after the start.
    const again = await start({ dm: { everyDays: 30 } }, url);
    const { schedule } = (await call(again, 'GET', 'dm/status')).body;
    expect(schedule).toMatchObject({ enabled: true, everyDays: 30, nextAtDay: before.at(-1).day + 30 });
    await sleep(2500);
    expect(await rows()).toHaveLength(before.length);
    // A jump of three months is one proposal, not three.
    await call(again, 'POST', 'clock', { advanceDays: 30 });
    await call(again, 'POST', 'clock', { advanceDays: 30 });
    await until('the next one', async () => (await rows()).length > before.length, 10_000);
    await sleep(2500);
    expect(await rows()).toHaveLength(before.length + 1);
    expect((await call(again, 'GET', 'audit')).body.entries.find((e: any) => e.action === 'dm.run').actor).toBe('schedule');
  }, 90_000);
});

describe('the page of the game master', () => {
  it('comes with a policy that lets nothing in and nothing out', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'frontier-static-'));
    cleanup(() => rm(dir, { recursive: true, force: true }));
    await writeFile(join(dir, 'admin.html'), '<!doctype html><title>GM</title>');
    await writeFile(join(dir, 'index.html'), '<!doctype html><title>Game</title>');
    const s = await start({ staticDir: dir });
    for (const path of ['/admin.html', '/%61dmin.html', '//admin.html']) {
      const res = await fetch(s.http + path);
      expect(res.status, path).toBe(200);
      const policy = res.headers.get('content-security-policy') ?? '';
      expect(policy, path).toMatch(/^default-src 'none'; script-src 'self'; .*connect-src 'self'.*frame-ancestors 'none'/);
      expect(policy).not.toMatch(/unsafe|\*|https?:/);
      expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    }
    expect((await fetch(`${s.http}/`)).headers.get('content-security-policy')).toBeNull();
  });
});
