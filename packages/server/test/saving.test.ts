import type { IncomingMessage } from 'node:http';
import { emptyGear, rollItem, type ItemInstance } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { accountApi } from '../../../tests/bots/client.ts';
import { createKeyedLock } from '../src/db/persistence.ts';
import { belongingsFrom, diffItems, hasGaps, itemRow, type Belongings, type ItemRow } from '../src/db/state.ts';
import { createRateLimiter } from '../src/net/rateLimit.ts';
import { clientAddress } from '../src/net/validate.ts';
import { bootServer, sleep } from './helpers.ts';

/** The parts of saving that need no database. Everything else: tests/integration. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

const item = (uid: string, base = 'sword'): ItemInstance => rollItem(base, 3, 'rare', () => 0.5, uid);
const inv = (bag: ItemInstance[], weapon: ItemInstance | null = null, bank: ItemInstance[] = []): Belongings => ({ inv: { bag, gear: { ...emptyGear(), mainhand: weapon }, total: {}, coins: 0, goods: {} }, bank });

describe('item changes', () => {
  const [a, b, c] = [item('a'), item('b'), item('c')];
  /** What the database would hold afterwards, enforcing its unique keys along the way. */
  const apply = (rows: ItemRow[], from: Belongings | null, to: Belongings): ItemRow[] => {
    const { remove, put } = diffItems(from, to);
    const left = remove === 'all' ? [] : rows.filter((r) => !remove.includes(r.uid));
    for (const row of put) {
      expect(left.some((r) => r.uid === row.uid), 'uid').toBe(false);
      expect(left.some((r) => r.location === row.location && (row.location !== 'gear' ? r.bag_pos === row.bag_pos : r.gear_place === row.gear_place)), 'place').toBe(false);
      left.push(row);
    }
    return left;
  };
  const strip = ({ inv: { bag, gear }, bank }: Belongings): unknown => ({ bag, gear, bank });

  it('writes nothing when nothing changed, and only what moved otherwise', () => {
    const full = inv([a, b], c);
    expect(diffItems(full, full)).toEqual({ remove: [], put: [] });
    expect(diffItems(full, { ...full, inv: { ...full.inv, total: { power: 9 } } })).toEqual({ remove: [], put: [] });
    expect(diffItems(full, inv([a], c))).toEqual({ remove: ['b'], put: [] });
    expect(diffItems(full, inv([a, b, item('d')], c)).put.map((r) => r.uid)).toEqual(['d']);
  });

  it('writes a thing again when it has become somebody\'s own, or changed fingers', () => {
    const ring = item('r', 'ring'), on = (gear: Partial<Belongings['inv']['gear']>, bag: ItemInstance[] = []): Belongings => ({ ...inv(bag), inv: { ...inv(bag).inv, gear: { ...emptyGear(), ...gear } } });
    expect(diffItems(on({}, [ring]), on({}, [{ ...ring, bound: true }])).put).toMatchObject([{ uid: 'r', bound: true, location: 'bag' }]);
    expect(diffItems(on({ finger1: ring }), on({ finger2: ring }))).toMatchObject({ remove: ['r'], put: [{ uid: 'r', gear_place: 'finger2' }] });
  });

  it('gets from any inventory to any other without breaking a unique key', () => {
    const states = [inv([]), inv([a, b, c]), inv([c, b, a]), inv([a, b], c), inv([c, b], a), inv([b], a), inv([], b), inv([a, c], b), inv([], null, [a, b, c]), inv([a], null, [c, b]), inv([b], c, [a]), inv([c, a], null, [b])];
    for (const from of states) for (const to of states) {
      const start = apply([], inv([]), from);
      expect(strip(belongingsFrom(apply(start, from, to)))).toEqual(strip(to));
      // Also when we do not know what is there.
      expect(strip(belongingsFrom(apply(start, null, to)))).toEqual(strip(to));
    }
  });
});

describe('places', () => {
  it('that are missing in the bag or the bank are noticed', () => {
    const at = (uid: string, location: 'bag' | 'bank', bag_pos: number): ItemRow => itemRow(item(uid), { location, bag_pos, gear_place: null });
    expect(hasGaps([at('a', 'bag', 1), at('b', 'bag', 0), at('c', 'bank', 0)])).toBe(false);
    expect(hasGaps([at('a', 'bag', 0), at('b', 'bag', 2)])).toBe(true);
    expect(hasGaps([at('a', 'bag', 0), at('b', 'bank', 1)])).toBe(true);
  });
});

describe('keyed lock', () => {
  it('runs one at a time per key, in order, and survives failures', async () => {
    const lock = createKeyedLock();
    const log: string[] = [];
    const work = (key: string, name: string, ms: number, fail = false) => lock(key, async () => {
      log.push(`+${name}`);
      await sleep(ms);
      log.push(`-${name}`);
      if (fail) throw new Error(name);
      return name;
    });
    const all = await Promise.allSettled([work('x', '1', 30, true), work('x', '2', 5), work('y', '3', 1)]);
    expect(all.map((r) => r.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
    expect(log.filter((l) => !l.includes('3'))).toEqual(['+1', '-1', '+2', '-2']);
    expect(log.indexOf('-3')).toBeLessThan(log.indexOf('-1'));
  });
});

describe('rate limiter', () => {
  it('allows a burst, says how long to wait, and refills', () => {
    let now = 0;
    const limiter = createRateLimiter({ perMinute: 6, burst: 2 }, 1, () => now);
    expect([limiter.take('a'), limiter.take('a'), limiter.take('a'), limiter.take('b')]).toEqual([0, 0, 10, 0]);
    now = 10_000;
    expect([limiter.take('a'), limiter.take('a')]).toEqual([0, 10]);
    now = 1_000_000;
    expect([1, 2, 3].map(() => limiter.take('a') === 0)).toEqual([true, true, false]);
  });

  it('counts by the address that really connected', () => {
    const from = (remoteAddress: string, forwarded?: string): IncomingMessage => ({ socket: { remoteAddress }, headers: forwarded ? { 'x-forwarded-for': forwarded } : {} }) as unknown as IncomingMessage;
    expect(clientAddress(from('::ffff:10.0.0.7'), false)).toBe('10.0.0.7');
    // Anyone can send this header; only our own proxy's entry, the last one, counts.
    expect(clientAddress(from('10.0.0.7', '1.2.3.4'), false)).toBe('10.0.0.7');
    expect(clientAddress(from('127.0.0.1', '6.6.6.6, 1.2.3.4'), true)).toBe('1.2.3.4');
    // One household, however many addresses it uses.
    expect(clientAddress(from('2001:db8:1:2:aaaa::1'), false)).toBe(clientAddress(from('2001:db8:1:2:bbbb:1:2:3'), false));
    expect(clientAddress(from('2001:db8::1'), false)).toBe('2001:db8:0:0::/64');
    expect(clientAddress(from('2001:db8:1:3::1'), false)).not.toBe(clientAddress(from('2001:db8:1:2::1'), false));
  });
});

describe('the sandbox', () => {
  it('has no accounts and says so', async () => {
    const s = await bootServer();
    cleanup.push(() => s.close());
    const api = accountApi(s.http);
    expect((await api.call('GET', '/api/config')).body).toEqual({ ephemeral: true, dev: true, startZone: 'sandbox' });
    expect(await api.call('POST', '/api/auth/login', { username: 'a', password: 'b' })).toMatchObject({ status: 503, body: { error: { code: 'unavailable' } } });
    const health = async (): Promise<any> => (await api.call('GET', '/api/health')).body;
    // Healthy means ticking, and the first tick is a moment away.
    for (let i = 0; i < 100 && !(await health()).ok; i++) await sleep(20);
    expect(await health()).toMatchObject({ ok: true, db: null, unsaved: 0 });
  });
});
