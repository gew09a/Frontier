import type { IncomingMessage } from 'node:http';
import { isIPv6 } from 'node:net';
import type { ZodType } from 'zod';
import { clientMsgSchema } from '@frontier/shared/validation';
import type { ClientMsg } from '@frontier/shared';
import { ApiError, type ApiErrorCode } from '../http/errors.ts';

/**
 * THE input validation layer. Every byte a client sends passes through `check` before anything
 * else sees it, in the order cheapest-first: frame type → size → total rate → JSON → schema →
 * per-type rate. What comes out is a well-formed ClientMsg; whether it is ALLOWED (range,
 * cooldown, ownership) is decided by the system that owns the rule.
 *
 * Honest clients never send garbage or hundreds of messages a second, so those are strikes.
 * Strikes fade over time; collecting too many disconnects the client. Going over the limit of a
 * single message type is different: that is what a held key or a mashed button looks like, and it
 * only costs the surplus messages.
 *
 * HTTP requests come through here too: see `readBody`, `bearerToken` and `clientAddress` below.
 */

/** 30 commands with full-precision floats are ~2 KB, so this is generous for every real message. */
export const MAX_MESSAGE_BYTES = 4096;
/** The socket library kills the connection outright above this, before buffering the payload. */
export const SOCKET_MAX_PAYLOAD = 16 * 1024;

const STRIKE_LIMIT = 12;
const STRIKE_FADE_PER_SEC = 0.25;

export type RejectCode = 'binary' | 'size' | 'json' | 'schema' | 'rate';
export type Verdict =
  | { ok: true; msg: ClientMsg }
  | { ok: false; code: RejectCode; detail: string; /** Too many strikes: disconnect now. */ kick: boolean };

interface Bucket { tokens: number; readonly perSec: number; readonly burst: number }

/** [messages per second, burst]. Bursts absorb what a stalled TCP connection delivers at once. */
const LIMITS: Readonly<Record<ClientMsg['t'], readonly [number, number]>> = {
  join: [0.5, 3],
  input: [75, 240],
  target: [15, 30],
  cast: [20, 30],
  stopCast: [10, 20],
  auto: [5, 10],
  interact: [5, 10],
  loot: [5, 10],
  equip: [5, 10],
  unequip: [5, 10],
  destroyItem: [5, 10],
  quest: [3, 6],
  respawn: [1, 3],
  chat: [1, 5],
  ping: [5, 20],
  dev: [10, 40],
};
const TOTAL_LIMIT = [120, 320] as const;

function bucket([perSec, burst]: readonly [number, number]): Bucket {
  return { tokens: burst, perSec, burst };
}

export interface Validator {
  check(data: Buffer, isBinary: boolean, now: number): Verdict;
  readonly strikes: number;
}

/** One per connection. `now` is in milliseconds and must not go backwards. */
export function createValidator(startedAt: number): Validator {
  const buckets = Object.fromEntries(Object.entries(LIMITS).map(([t, l]) => [t, bucket(l)])) as Record<ClientMsg['t'], Bucket>;
  const total = bucket(TOTAL_LIMIT);
  let last = startedAt;
  let strikes = 0;

  const refill = (now: number): void => {
    const dt = Math.max(0, now - last) / 1000;
    if (dt === 0) return;
    last = now;
    strikes = Math.max(0, strikes - dt * STRIKE_FADE_PER_SEC);
    total.tokens = Math.min(total.burst, total.tokens + dt * total.perSec);
    for (const t in buckets) {
      const b = buckets[t as ClientMsg['t']];
      b.tokens = Math.min(b.burst, b.tokens + dt * b.perSec);
    }
  };
  const take = (b: Bucket): boolean => {
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  };
  const reject = (code: RejectCode, detail: string, weight = 1): Verdict => {
    strikes += weight;
    return { ok: false, code, detail, kick: weight > 0 && strikes >= STRIKE_LIMIT };
  };

  return {
    check(data, isBinary, now) {
      refill(now);
      if (isBinary) return reject('binary', 'text frames only');
      if (data.length > MAX_MESSAGE_BYTES) return reject('size', `message larger than ${MAX_MESSAGE_BYTES} bytes`);
      if (!take(total)) return reject('rate', 'too many messages');
      let raw: unknown;
      try { raw = JSON.parse(data.toString('utf8')); } catch { return reject('json', 'not valid JSON'); }
      const parsed = clientMsgSchema.safeParse(raw);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        return reject('schema', issue ? `${issue.path.join('.') || 'message'}: ${issue.message}`.slice(0, 160) : 'invalid message');
      }
      if (!take(buckets[parsed.data.t])) return reject('rate', `too many ${parsed.data.t} messages`, 0);
      return { ok: true, msg: parsed.data };
    },
    get strikes() { return strikes; },
  };
}

// ── HTTP ────────────────────────────────────────────────────────────────────────

/** The longest legal body is a login: well under 1 KB. */
export const MAX_BODY_BYTES = 4096;

/**
 * Reads and validates a JSON body. Every way it can be wrong ends in an ApiError that says how;
 * `codes` gives single fields an error code of their own.
 */
export async function readBody<T>(req: IncomingMessage, schema: ZodType<T>, codes: Readonly<Record<string, ApiErrorCode>> = {}): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  // Leaving the loop must not cut the connection, or the answer would never arrive.
  for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new ApiError('too_large', `The request is larger than ${MAX_BODY_BYTES} bytes.`);
    chunks.push(chunk);
  }
  let raw: unknown;
  try { raw = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new ApiError('invalid', 'The request is not valid JSON.'); }
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  // The messages name the rule, never the value: it may be a password.
  const issue = parsed.error.issues[0];
  throw new ApiError(codes[String(issue?.path[0])] ?? 'invalid', issue?.message ?? 'The request was not accepted.');
}

/** The token of an `Authorization: Bearer` header, or null. Whether it is worth anything is for the accounts to say. */
export function bearerToken(req: IncomingMessage): string | null {
  return /^Bearer ([\w-]{1,200})$/i.exec(req.headers.authorization ?? '')?.[1] ?? null;
}

/**
 * Who to count a request against. Only the hop added by our own proxy is believed. IPv6 users own
 * at least a /64, so counting single addresses would limit nobody.
 */
export function clientAddress(req: IncomingMessage, trustProxy: boolean): string {
  const forwarded = trustProxy ? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)?.trim() : '';
  const ip = (forwarded || req.socket.remoteAddress || 'unknown').replace(/^::ffff:/i, '');
  if (!isIPv6(ip)) return ip;
  const [head = '', tail] = ip.split('::');
  const left = head.split(':').filter(Boolean), right = (tail ?? '').split(':').filter(Boolean);
  const full = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  return `${full.slice(0, 4).join(':')}::/64`;
}
