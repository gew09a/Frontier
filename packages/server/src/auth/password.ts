import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/**
 * Password hashes: scrypt with a salt per user. The cost is stored inside the hash, so it can be
 * raised later without breaking old logins (see `needsRehash`).
 */
export interface Cost { N: number; r: number; p: number }

/** OWASP's recommendation for 32 MB per hash; about a third of a second on one core. */
export const COST: Readonly<Cost> = { N: 2 ** 15, r: 8, p: 3 };
const SALT_BYTES = 16, KEY_BYTES = 32;
/** Refuses to even try a stored cost beyond this, whatever is in the database. */
const MAX_MEMORY = 256 * 1024 * 1024;

/** Hashing uses the thread pool, never the game loop, and never more than this many cores. */
const PARALLEL = 2;
const MAX_WAITING = 40;
let running = 0;
const waiting: (() => void)[] = [];

/** More logins are waiting than can be answered in reasonable time. */
export class HashingOverloaded extends Error {}

async function derive(password: string, salt: Buffer, cost: Cost): Promise<Buffer> {
  if (running >= PARALLEL) {
    if (waiting.length >= MAX_WAITING) throw new HashingOverloaded('too many logins at once');
    // Whoever finishes hands over its place, so `running` stays as it is.
    await new Promise<void>((resolve) => { waiting.push(resolve); });
  } else running++;
  try {
    const options: ScryptOptions = { N: cost.N, r: cost.r, p: cost.p, maxmem: MAX_MEMORY };
    return await new Promise((resolve, reject) => {
      // Normalised, so the same password typed on another keyboard or system is the same bytes.
      scrypt(password.normalize('NFKC'), salt, KEY_BYTES, options, (err, key) => { if (err) reject(err); else resolve(key); });
    });
  } finally {
    const next = waiting.shift();
    if (next) next(); else running--;
  }
}

/** `scrypt$N$r$p$salt$key`, the last two in base64url. */
export async function hashPassword(password: string, cost: Cost = COST): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, salt, cost);
  return ['scrypt', cost.N, cost.r, cost.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

function parse(stored: string): { cost: Cost; salt: Buffer; key: Buffer } | null {
  const [kind, N, r, p, salt, key, ...rest] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !key || rest.length > 0) return null;
  const cost = { N: Number(N), r: Number(r), p: Number(p) };
  if (![cost.N, cost.r, cost.p].every((v) => Number.isInteger(v) && v > 0)) return null;
  return { cost, salt: Buffer.from(salt, 'base64url'), key: Buffer.from(key, 'base64url') };
}

let decoy: Promise<string> | undefined;

/**
 * `stored` is null when there is no such user. That case costs exactly the same work, so the
 * response time does not reveal which usernames exist.
 */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const real = stored === null ? null : parse(stored);
  const against = real ?? parse(await (decoy ??= hashPassword(randomBytes(16).toString('hex'))))!;
  const key = await derive(password, against.salt, against.cost);
  return key.length === against.key.length && timingSafeEqual(key, against.key) && real !== null;
}

/** Prepare the decoy at startup, or the first unknown username would take twice as long. */
export async function warmUp(): Promise<void> {
  await (decoy ??= hashPassword(randomBytes(16).toString('hex')));
}

export function needsRehash(stored: string): boolean {
  const c = parse(stored)?.cost;
  return !c || c.N !== COST.N || c.r !== COST.r || c.p !== COST.p;
}
