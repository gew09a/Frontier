import { z } from 'zod';
import { dmDirectiveSchema, type DMDirective, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { SYSTEM_PROMPT } from './prompt.ts';
import { ProviderError, type DmProvider } from './provider.ts';
import { directiveJsonSchema } from './strictSchema.ts';

export interface OpenAiOptions {
  /** Null: this provider is not available. Never logged, never part of an error. */
  key: string | null;
  model: string;
  baseUrl: string;
  /** Test hooks. */
  timeoutMs?: number;
  backoffMs?: number;
}

const TIMEOUT_MS = 120_000;
const TRIES = 3, BACKOFF_MS = 1000, MAX_WAIT_MS = 20_000;
/** Includes what the model thinks before it writes. The directive itself is about 1000 tokens. */
const MAX_OUTPUT_TOKENS = 16_000;

/** The parts of a response we look at. Everything else may change without us noticing. */
const answerSchema = z.object({
  status: z.string().nullish(),
  incomplete_details: z.object({ reason: z.string().nullish() }).nullish(),
  error: z.object({ code: z.string().nullish(), message: z.string().nullish() }).nullish(),
  output: z.array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().nullish(), refusal: z.string().nullish() })).nullish() })).default([]),
});
const errorSchema = z.object({ error: z.object({ code: z.string().nullish(), type: z.string().nullish(), message: z.string().nullish() }) });

type Message = { role: 'system' | 'user' | 'assistant'; content: string };

export function createOpenAiProvider(o: OpenAiOptions): DmProvider {
  const { key, model } = o, timeoutMs = o.timeoutMs ?? TIMEOUT_MS, backoffMs = o.backoffMs ?? BACKOFF_MS;
  // Many tools want the address with /v1 at the end, so people will write it that way.
  const url = `${o.baseUrl.replace(/\/+$/, '').replace(/\/v1$/, '')}/v1/responses`;
  /** Error messages of the API may quote a part of the key. */
  const harmless = (text: string): string => (key ? text.replaceAll(key, '[key]') : text).replace(/\bsk-[\w*.-]+/g, '[key]').slice(0, 300);

  /** Sends one request, repeats it when that may help, and returns the text of the answer. */
  const ask = async (input: Message[], signal: AbortSignal): Promise<string> => {
    const body = JSON.stringify({
      model, input, max_output_tokens: MAX_OUTPUT_TOKENS, store: false,
      text: { format: { type: 'json_schema', name: 'dm_directive', strict: true, schema: directiveJsonSchema() } },
    });
    for (let attempt = 1; ; attempt++) {
      let problem: string, wait = backoffMs * 2 ** (attempt - 1);
      // Covers the whole exchange, the body included.
      const limit = AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
      try {
        // A redirect would carry the key to wherever it points.
        const res = await fetch(url, { method: 'POST', redirect: 'error', signal: limit, headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body });
        const text = await res.text();
        if (res.ok) return readAnswer(text);
        problem = explain(res.status, text);
        const patience = Number(res.headers.get('retry-after'));
        if (patience > 0) wait = Math.max(wait, patience * 1000);
      } catch (err) {
        if (err instanceof ProviderError) throw err;
        if (signal.aborted) throw new ProviderError('The server is shutting down.');
        if (limit.aborted) throw new ProviderError(`OpenAI did not answer within ${Math.round(timeoutMs / 1000)} seconds.`);
        problem = `OpenAI could not be reached (${harmless(cause(err))}).`;
      }
      if (attempt >= TRIES || wait > MAX_WAIT_MS) throw new ProviderError(`${problem} Gave up after ${attempt} ${attempt === 1 ? 'try' : 'tries'}.`);
      await pause(wait, signal);
    }
  };

  /** Returns what went wrong if trying again may help, and throws if not. */
  const explain = (status: number, text: string): string => {
    const e = parse(errorSchema, text)?.error, detail = e?.message ? ` It says: ${harmless(e.message)}` : '';
    // The body of a 401 quotes the key.
    if (status === 401) throw new ProviderError('OpenAI refused the key (401). Check OPENAI_API_KEY.');
    if (status === 403) throw new ProviderError('OpenAI does not allow this key to do that (403). Check the project and the permissions of OPENAI_API_KEY.');
    if (status === 404 || e?.code === 'model_not_found') throw new ProviderError(`OpenAI does not know the model "${model}", or this key may not use it (${status}). Set OPENAI_MODEL to a current one.`);
    if (e?.code === 'insufficient_quota') throw new ProviderError('The OpenAI account has no credit left (insufficient_quota).');
    if (status === 429) return 'OpenAI is limiting our requests (429).';
    if (status >= 500 || status === 408 || status === 409) return `OpenAI has a problem of its own (${status}).`;
    throw new ProviderError(`OpenAI did not accept the request (${status}).${detail}`);
  };

  const readAnswer = (text: string): string => {
    const a = parse(answerSchema, text);
    if (!a) throw new ProviderError('OpenAI sent something that is not an answer.');
    const parts = a.output.flatMap((item) => (item.type === 'message' ? item.content ?? [] : []));
    const refusal = parts.find((p) => p.type === 'refusal');
    if (refusal) throw new ProviderError(`The model declined: ${harmless(refusal.refusal || 'no reason given')}`);
    if (a.status === 'incomplete') throw new ProviderError(`The model did not finish its answer (${harmless(a.incomplete_details?.reason ?? 'unknown reason')}).`);
    if (a.status !== 'completed') throw new ProviderError(`The model failed (${harmless(a.error?.message ?? a.status ?? 'no status')}).`);
    return parts.filter((p) => p.type === 'output_text').map((p) => p.text ?? '').join('');
  };

  return {
    id: 'openai', model,
    unavailable: key ? null : 'OPENAI_API_KEY is not set on the server.',
    async propose(snapshot: WorldTelemetrySnapshot, { signal }): Promise<DMDirective> {
      if (!key) throw new ProviderError('OPENAI_API_KEY is not set on the server.');
      const input: Message[] = [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: JSON.stringify(snapshot) }];
      const first = await ask(input, signal), problems = check(first);
      if (typeof problems !== 'string') return problems;
      // Once. A model that cannot do it with the mistakes in front of it will not do it on the fifth try either.
      const second = check(await ask([...input, { role: 'assistant', content: first }, { role: 'user', content: `That was not a valid directive. Problems:\n${problems}\nReturn the whole directive again, corrected.` }], signal));
      if (typeof second !== 'string') return second;
      throw new ProviderError(`The model's answer broke the rules twice: ${harmless(second.split('\n')[0]!)}`);
    },
  };
}

/** The directive, or what is wrong with it. */
function check(text: string): DMDirective | string {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return '- not valid JSON'; }
  const r = dmDirectiveSchema.safeParse(raw);
  return r.success ? r.data : r.error.issues.slice(0, 12).map((i) => `- ${i.path.join('.') || 'directive'}: ${i.message}`).join('\n');
}

function parse<T>(schema: z.ZodType<T>, text: string): T | null {
  try { return schema.safeParse(JSON.parse(text)).data ?? null; } catch { return null; }
}

/** fetch hides the reason one level deeper. */
const cause = (err: unknown): string => { const e = err as { cause?: { code?: string; message?: string }; message?: string }; return e.cause?.code ?? e.cause?.message ?? e.message ?? 'unknown'; };

const pause = (ms: number, signal: AbortSignal): Promise<void> => new Promise((resolve, reject) => {
  const stop = (): void => { clearTimeout(timer); reject(new ProviderError('The server is shutting down.')); };
  const timer = setTimeout(() => { signal.removeEventListener('abort', stop); resolve(); }, ms);
  if (signal.aborted) stop(); else signal.addEventListener('abort', stop, { once: true });
});
