import type { IncomingMessage } from 'node:http';
import { isIPv4, isIPv6 } from 'node:net';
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
 * HTTP requests come through here too: see `readBody`, `readDirective`, `readQuery`,
 * `bearerToken` and `clientAddress` below.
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
  swapWorn: [5, 10],
  destroyItem: [5, 10],
  moveItem: [8, 16],
  sortBag: [2, 4],
  bank: [5, 10],
  quest: [3, 6],
  service: [3, 6],
  answer: [3, 6],
  trade: [8, 20],
  sellJunk: [2, 4],
  train: [4, 8],
  useGood: [4, 8],
  talents: [2, 6],
  respec: [1, 3],
  bar: [6, 20],
  respawn: [1, 3],
  way: [1, 3], find: [4, 8], craft: [3, 6], front: [6, 16], proving: [6, 20], skin: [5, 10],
  civic: [5, 12],
  tool: [4, 8],
  chat: [1, 5],
  party: [3, 10],
  partyMark: [2, 6],
  friend: [3, 10],
  barter: [8, 24],
  whisper: [1, 5],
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

/** What anybody may send. The longest legal body is a login: well under 1 KB. */
export const MAX_BODY_BYTES = 4096;
/** Something for the developer to read: a thousand characters in any script, and what goes with them. */
export const MAX_FEEDBACK_BYTES = 8192;
/** For administrators: a directive with every text at full length, in any script. */
export const MAX_DIRECTIVE_BYTES = 64 * 1024;

/**
 * Reads and validates a JSON body. Every way it can be wrong ends in an ApiError that says how;
 * `codes` gives single fields an error code of their own.
 */
export async function readBody<T>(req: IncomingMessage, schema: ZodType<T>, codes: Readonly<Record<string, ApiErrorCode>> = {}, maxBytes = MAX_BODY_BYTES): Promise<T> {
  const parsed = schema.safeParse(await readJson(req, maxBytes));
  if (parsed.success) return parsed.data;
  // The messages name the rule, never the value: it may be a password.
  const issue = parsed.error.issues[0];
  throw new ApiError(codes[String(issue?.path[0])] ?? 'invalid', issue?.message ?? 'The request was not accepted.');
}

/** For a body with a directive in it. A person is editing that, so they hear about everything that is wrong, by its place in the directive. */
export async function readDirective<T>(req: IncomingMessage, schema: ZodType<T>): Promise<T> {
  const parsed = schema.safeParse(await readJson(req, MAX_DIRECTIVE_BYTES));
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues.slice(0, 50).map((i) => ({ path: i.path[0] === 'directive' ? i.path.slice(1) : i.path, message: i.message }));
  throw new ApiError('invalid', 'The directive does not have the right form.', null, { status: 422, details: { issues } });
}

/** The parameters after the question mark. */
export function readQuery<T>(url: URL, schema: ZodType<T>): T {
  const parsed = schema.safeParse(Object.fromEntries(url.searchParams));
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  throw new ApiError('invalid', `${issue?.path.join('.') ?? 'query'}: ${issue?.message ?? 'not accepted'}`);
}

async function readJson(req: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  // Leaving the loop must not cut the connection, or the answer would never arrive.
  for await (const chunk of req.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) throw new ApiError('too_large', `The request is larger than ${maxBytes} bytes.`);
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new ApiError('invalid', 'The request is not valid JSON.'); }
}

/** The token of an `Authorization: Bearer` header, or null. Whether it is worth anything is for the accounts to say. */
export function bearerToken(req: IncomingMessage): string | null {
  return /^Bearer (\S{1,512})$/i.exec(req.headers.authorization ?? '')?.[1] ?? null;
}

/** The eight groups of an IPv6 address, or null. */
function groupsOf(ip: string): string[] | null {
  if (!isIPv6(ip)) return null;
  const [head = '', tail] = ip.split('%')[0]!.split('::');
  const left = head.split(':').filter(Boolean), right = (tail ?? '').split(':').filter(Boolean);
  const full = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
  // One spelling for each: "0db8" and "db8" are the same.
  return full.map((g) => g.toLowerCase().replace(/^0+(?=.)/, ''));
}

/**
 * Who to count a request against. Only the hop added by our own proxy is believed. IPv6 users own
 * at least a /64, so counting single addresses would limit nobody.
 */
export function clientAddress(req: IncomingMessage, trustProxy: boolean): string {
  const forwarded = trustProxy ? String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)?.trim() : '';
  const ip = (forwarded || req.socket.remoteAddress || 'unknown').replace(/^::ffff:/i, '');
  const groups = groupsOf(ip);
  return groups ? `${groups.slice(0, 4).join(':')}::/64` : ip;
}

/**
 * Who such an address belongs to together with others: one customer is easily given a whole /48,
 * which is 65,536 of the above. For IPv4 the 256 neighbours, which is only good for taking turns.
 */
export function networkOf(address: string): string {
  if (address.endsWith('::/64')) return `${address.slice(0, -'::/64'.length).split(':').slice(0, 3).join(':')}::/48`;
  return isIPv4(address) ? address.replace(/\.\d+$/, '.0/24') : address;
}
