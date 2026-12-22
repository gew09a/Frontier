import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { NODES, NODE_IDS, neighbors } from '@frontier/shared';
import { GUARDRAILS, dmDirectiveSchema, type DMDirective, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.ts';
import { createOpenAiProvider, type OpenAiOptions } from '../src/dm/openai.ts';
import { SYSTEM_PROMPT } from '../src/dm/prompt.ts';
import { directiveJsonSchema, type JsonSchema } from '../src/dm/strictSchema.ts';

/**
 * The provider for live models against a server of our own that answers like OpenAI's documentation
 * says theirs does. These tests have never talked to the real thing.
 */
const KEY = 'sk-test-this-must-never-show-up-anywhere-1234';
interface Got { method: string; url: string; headers: IncomingHttpHeaders; body: any }
interface Reply { status?: number; headers?: Record<string, string>; body?: unknown; /** Never answers. */ silent?: boolean }

const open: Server[] = [];
afterEach(() => { for (const s of open.splice(0)) { s.closeAllConnections(); s.close(); } });

/** Gives these answers one after the other, the last one for ever. */
async function fake(...replies: Reply[]): Promise<{ got: Got[]; baseUrl: string }> {
  const got: Got[] = [];
  const server = createServer((req, res) => {
    let text = '';
    req.on('data', (d) => { text += d; });
    req.on('end', () => {
      const r = replies[Math.min(got.length, replies.length - 1)]!;
      got.push({ method: req.method!, url: req.url!, headers: req.headers, body: JSON.parse(text) });
      if (r.silent) return;
      res.writeHead(r.status ?? 200, { 'content-type': 'application/json', ...r.headers });
      res.end(typeof r.body === 'string' ? r.body : JSON.stringify(r.body));
    });
  });
  open.push(server);
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return { got, baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}

const answer = (text: string, more: object = {}): Reply => ({ body: {
  id: 'resp_1', object: 'response', status: 'completed', error: null, incomplete_details: null, model: 'some-model',
  output: [{ type: 'reasoning', id: 'rs_1', summary: [] }, { type: 'message', id: 'msg_1', status: 'completed', role: 'assistant', content: [{ type: 'output_text', text, annotations: [] }] }], ...more,
} });
const failure = (status: number, code: string, message = 'No.', headers: Record<string, string> = {}): Reply => ({ status, headers, body: { error: { message, type: 'some_error', param: null, code } } });

const directive: DMDirective = { version: 1, summary: 'A quiet week with better loot.', tension: 'breather', reasoning: 'They have earned it.', actions: [{ type: 'set_loot_modifier', node: 'dawnhold', rarityBonus: 0.05, days: 2 }, { type: 'publish_rumor', node: 'dawnhold', text: 'The stew is good.' }] };
const GOOD = answer(JSON.stringify(directive));
const snapshot: WorldTelemetrySnapshot = {
  version: 1, takenAt: '2026-12-22T00:00:00.000Z', gameDay: 3, population: { online: 1, active24h: 1, active7d: 1, avgLevel: 3, byClass: { mage: 1 } },
  nodes: NODE_IDS.map((id) => ({ id, name: NODES[id].name, kind: NODES[id].kind, owner: 'neutral' as const, tier: 0, xp: 0, stronghold: 0, pressure: 0, ruined: false, neighbors: [...neighbors(id)], traffic: 0 })),
  combat: { kills: 1, deaths: 0, wipeRate: 0, clearRate: 1, bossKills: 0, strongholdsRazed: 0 }, quests: { accepted: 0, completed: 0, byKind: {} }, sieges: { active: [], recent: [] }, history: [],
};
const provider = (baseUrl: string, more: Partial<OpenAiOptions> = {}) => createOpenAiProvider({ key: KEY, model: 'test-model', baseUrl, timeoutMs: 5000, backoffMs: 1, ...more });
const propose = (baseUrl: string, more: Partial<OpenAiOptions> = {}, signal = new AbortController().signal): Promise<DMDirective> => provider(baseUrl, more).propose(snapshot, { snapshotId: 'x', signal });
/** The message of the failure, which must never contain the key. */
const complaint = async (work: Promise<unknown>): Promise<string> => {
  const message = await work.then(() => 'it worked', (err: Error) => `${err.name}: ${err.message}`);
  expect(message).not.toContain('sk-');
  return message;
};

describe('the request', () => {
  it('is what the Responses API wants: strict schema, system prompt, and the snapshot as data', async () => {
    const { got, baseUrl } = await fake(GOOD);
    expect(await propose(baseUrl)).toEqual(directive);
    expect(got).toHaveLength(1);
    const { method, url, headers, body } = got[0]!;
    expect([method, url, headers['content-type'], headers.authorization]).toEqual(['POST', '/v1/responses', 'application/json', `Bearer ${KEY}`]);
    expect(body).toMatchObject({ model: 'test-model', store: false, text: { format: { type: 'json_schema', name: 'dm_directive', strict: true } } });
    expect(body.input.map((m: any) => m.role)).toEqual(['system', 'user']);
    expect(body.input[0].content).toMatch(/dungeon master/);
    expect(JSON.parse(body.input[1].content)).toEqual(snapshot);
    expect(JSON.stringify(body)).not.toContain(KEY);
  });

  it('tells the model the rules as they are, with the numbers', () => {
    for (const rule of ['Intensity at most: 1 with fewer than 5 players, 2 with fewer than 15 players, otherwise 3.', `A world boss needs ${GUARDRAILS.minPlayersForBoss} players`, 'at dawnhold', 'The enemy never builds by itself', '"note" is what the game master wrote']) expect(SYSTEM_PROMPT).toContain(rule);
    expect(SYSTEM_PROMPT).not.toMatch(/undefined|NaN|\[object|=>/);
  });

  it('has a schema that strict mode accepts, all the way down', () => {
    const allowed = new Set(['type', 'enum', 'anyOf', 'items', 'properties', 'required', 'additionalProperties', 'description', 'minLength', 'maxLength', 'pattern', 'minimum', 'maximum', 'minItems', 'maxItems']);
    let objects = 0;
    const walk = (s: JsonSchema, depth: number): void => {
      expect(depth).toBeLessThanOrEqual(10);
      for (const key of Object.keys(s)) expect(allowed, key).toContain(key);
      if (s.type === 'object') {
        objects++;
        expect(s.additionalProperties).toBe(false);
        expect([...(s.required as string[])].sort()).toEqual(Object.keys(s.properties as object).sort());
      }
      for (const v of Object.values((s.properties ?? {}) as Record<string, JsonSchema>)) walk(v, depth + 1);
      for (const v of (s.anyOf ?? []) as JsonSchema[]) walk(v, depth);
      if (s.items) walk(s.items as JsonSchema, depth + 1);
    };
    const schema = directiveJsonSchema();
    expect(schema.type).toBe('object');
    walk(schema, 1);
    // The directive and its ten kinds of actions, each recognisable by its type.
    expect(objects).toBe(11);
    const kinds = ((schema.properties as any).actions.items.anyOf as any[]).map((a) => a.properties.type.enum);
    expect(kinds.flat().sort()).toEqual(dmDirectiveSchema.shape.actions.element.options.map((x) => x.shape.type.value).sort());
  });

  it('goes to the same place with and without /v1 in the address', async () => {
    for (const tail of ['/', '/v1', '/v1/']) {
      const { got, baseUrl } = await fake(GOOD);
      await propose(baseUrl + tail);
      expect(got[0]!.url).toBe('/v1/responses');
    }
  });
});

describe('answers that are no directive', () => {
  it('gets one chance to correct itself, with the problems in front of it', async () => {
    const bad = JSON.stringify({ ...directive, actions: [{ type: 'declare_siege', node: 'atlantis', intensity: 9, reason: 'x' }] });
    const { got, baseUrl } = await fake(answer(bad), GOOD);
    expect(await propose(baseUrl)).toEqual(directive);
    expect(got[1]!.body.input.map((m: any) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(got[1]!.body.input[2].content).toBe(bad);
    expect(got[1]!.body.input[3].content).toMatch(/actions\.0\.node[\s\S]*actions\.0\.intensity/);
  });
  it('gives up after the second one', async () => {
    const { got, baseUrl } = await fake(answer('{"version": 1, "summ'));
    expect(await complaint(propose(baseUrl))).toMatch(/broke the rules twice: - not valid JSON/);
    expect(got).toHaveLength(2);
  });
  it.each<[string, Reply, RegExp]>([
    ['a refusal', { body: { status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'I would rather not.' }] }] } }, /declined: I would rather not/],
    ['cut off', answer('{"version":1', { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } }), /did not finish its answer \(max_output_tokens\)/],
    ['filtered', { body: { status: 'incomplete', incomplete_details: { reason: 'content_filter' }, output: [] } }, /content_filter/],
    ['failed', { body: { status: 'failed', error: { code: 'server_error', message: 'Oops.' }, output: [] } }, /model failed \(Oops\.\)/],
    ['not even JSON', { body: '<html>Welcome to the hotel wifi</html>' }, /not an answer/],
  ])('%s is reported and not repeated', async (_, reply, want) => {
    const { got, baseUrl } = await fake(reply);
    expect(await complaint(propose(baseUrl))).toMatch(want);
    expect(got).toHaveLength(1);
  });
});

describe('trouble', () => {
  it.each<[string, Reply, RegExp]>([
    ['a wrong key', failure(401, 'invalid_api_key', `Incorrect API key provided: ${KEY}.`), /refused the key \(401\)\. Check OPENAI_API_KEY/],
    ['a key without permission', failure(403, 'forbidden', KEY), /403/],
    ['a model that is gone', failure(404, 'model_not_found', 'The model does not exist'), /does not know the model "test-model".*OPENAI_MODEL/],
    ['no credit', failure(429, 'insufficient_quota'), /no credit left/],
    ['a request it does not like', failure(400, 'invalid_json_schema', `Bad schema, ${KEY}, sk-proj-abc***xyz`), /did not accept the request \(400\)\. It says: Bad schema, \[key\], \[key\]/],
  ])('%s: says so at once', async (_, reply, want) => {
    const { got, baseUrl } = await fake(reply);
    expect(await complaint(propose(baseUrl))).toMatch(want);
    expect(got).toHaveLength(1);
  });

  it('tries again when that may help, and only so often', async () => {
    const ok = await fake(failure(500, 'server_error'), failure(429, 'rate_limit_exceeded'), GOOD);
    expect(await propose(ok.baseUrl)).toEqual(directive);
    expect(ok.got).toHaveLength(3);
    const never = await fake(failure(503, 'overloaded'));
    expect(await complaint(propose(never.baseUrl))).toMatch(/problem of its own \(503\)\. Gave up after 3 tries/);
    expect(never.got).toHaveLength(3);
  });

  it('waits as long as it is asked to, but not for ever', async () => {
    const soon = await fake(failure(429, 'rate_limit_exceeded', '', { 'retry-after': '1' }), GOOD);
    const started = performance.now();
    await propose(soon.baseUrl);
    expect(performance.now() - started).toBeGreaterThan(990);
    const later = await fake(failure(429, 'rate_limit_exceeded', '', { 'retry-after': '3600' }));
    expect(await complaint(propose(later.baseUrl))).toMatch(/limiting our requests \(429\)\. Gave up after 1 try/);
  });

  it('does not wait for a server that says nothing, and stops when the game server stops', async () => {
    const { baseUrl } = await fake({ silent: true });
    expect(await complaint(propose(baseUrl, { timeoutMs: 1000 }))).toMatch(/did not answer within 1 seconds/);
    const stop = new AbortController();
    const waiting = complaint(propose(baseUrl, {}, stop.signal));
    setTimeout(() => stop.abort(), 50);
    expect(await waiting).toMatch(/shutting down/);
    expect(await complaint(propose('http://127.0.0.1:1'))).toMatch(/could not be reached .*Gave up after 3 tries/);
  });

  it('does not take the key along when it is sent elsewhere', async () => {
    const elsewhere = await fake(GOOD);
    const { baseUrl } = await fake({ status: 307, headers: { location: `${elsewhere.baseUrl}/v1/responses` }, body: {} });
    expect(await complaint(propose(baseUrl))).toMatch(/could not be reached/);
    expect(elsewhere.got).toHaveLength(0);
  });

  it('is unavailable without a key', async () => {
    expect(provider('http://127.0.0.1:1', { key: null }).unavailable).toMatch(/OPENAI_API_KEY is not set/);
    expect(await complaint(propose('http://127.0.0.1:1', { key: null }))).toMatch(/OPENAI_API_KEY is not set/);
  });
});

describe('settings', () => {
  const dm = (env: Record<string, string>) => loadConfig({ DATABASE_URL: 'postgres://x/y', ...env }, []).dm;
  it('has sensible defaults: proposals by themselves only in production', () => {
    expect(dm({})).toEqual({ everyDays: 0, openAiKey: null, openAiModel: 'gpt-6.3-astra', openAiBaseUrl: 'https://api.openai.com' });
    expect(dm({ NODE_ENV: 'production' }).everyDays).toBe(7);
    expect(dm({ DM_EVERY_DAYS: '3', OPENAI_API_KEY: ` ${KEY}\n`, OPENAI_MODEL: 'other' })).toMatchObject({ everyDays: 3, openAiKey: KEY, openAiModel: 'other' });
  });
  it('refuses an interval that makes no sense, and an address that cannot keep a secret', () => {
    for (const v of ['-1', 'often', '0.0001', '1000']) expect(() => dm({ DM_EVERY_DAYS: v })).toThrow(/DM_EVERY_DAYS/);
    for (const v of ['http://api.example.com', 'ftp://127.0.0.1', 'api.openai.com']) expect(() => dm({ OPENAI_BASE_URL: v })).toThrow(/OPENAI_BASE_URL/);
    expect(dm({ OPENAI_BASE_URL: 'http://127.0.0.1:9000' }).openAiBaseUrl).toBe('http://127.0.0.1:9000');
  });
});
