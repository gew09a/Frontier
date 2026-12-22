import type { IncomingMessage } from 'node:http';
import { describe, expect, it } from 'vitest';
import { Overloaded, createFairQueue } from '../src/auth/fairQueue.ts';
import { createLoginGuard } from '../src/auth/loginGuard.ts';
import { clientAddress, networkOf } from '../src/net/validate.ts';

describe('who is asking', () => {
  const address = (ip: string): string => clientAddress({ headers: { 'x-forwarded-for': `1.1.1.1, ${ip}` }, socket: {} } as unknown as IncomingMessage, true);
  it('is a /64 for IPv6, however it is written, and belongs to a /48', () => {
    for (const ip of ['2001:db8:7:1::1', '2001:0DB8:0007:0001:ffff::9', '2001:db8:7:1:a:b:c:d']) expect(address(ip), ip).toBe('2001:db8:7:1::/64');
    expect(networkOf(address('2001:db8:7:1::1'))).toBe('2001:db8:7::/48');
    expect(networkOf(address('2001:db8:7:ffff::1'))).toBe('2001:db8:7::/48');
    expect(networkOf(address('2001:db8:8::1'))).toBe('2001:db8:8::/48');
    expect([address('10.1.2.3'), address('::ffff:10.1.2.3'), networkOf('10.1.2.3'), networkOf('unknown')]).toEqual(['10.1.2.3', '10.1.2.3', '10.1.2.0/24', 'unknown']);
  });
});

describe('the waiting line', () => {
  /** Work that ends when we say so. */
  function rig(options = { parallel: 1, places: 6, perGroup: 4 }) {
    const queue = createFairQueue(options), done: string[] = [], finish: (() => void)[] = [];
    const add = (group: string, name: string): Promise<string> => queue.run(group, () => new Promise<void>((resolve) => { finish.push(resolve); })).then(() => { done.push(name); return 'done'; }, (err: Error) => { if (!(err instanceof Overloaded)) throw err; return 'refused'; });
    const step = async (): Promise<void> => { finish.shift()?.(); for (let i = 0; i < 6; i++) await Promise.resolve(); };
    return { queue, done, add, step };
  }
  it('serves groups in turn', async () => {
    const { done, add, step } = rig();
    void add('a', 'a1'); void add('a', 'a2'); void add('a', 'a3'); void add('b', 'b1'); void add('c', 'c1');
    for (let i = 0; i < 5; i++) await step();
    expect(done).toEqual(['a1', 'a2', 'b1', 'c1', 'a3']);
  });
  it('gives nobody more than their share of places, and takes from the biggest group when it is full', async () => {
    const { queue, add, step, done } = rig();
    const flood = Array.from({ length: 9 }, (_, i) => add('flood', `f${i}`));
    expect(queue.waiting).toBe(4);
    const others = ['x', 'y', 'z', 'w'].map((g) => add(g, g));
    expect(queue.waiting).toBe(6);
    for (let i = 0; i < 9; i++) await step();
    expect(await Promise.all(others)).toEqual(['done', 'done', 'done', 'done']);
    expect((await Promise.all(flood)).filter((r) => r === 'done')).toHaveLength(3);
    expect(done).toEqual(['f0', 'f1', 'x', 'y', 'z', 'w', 'f2']);
    expect(queue.waiting).toBe(0);
  });
  it('goes on after work that fails', async () => {
    const queue = createFairQueue({ parallel: 1, places: 2, perGroup: 2 });
    const bad = queue.run('a', () => Promise.reject(new Error('no')));
    const good = queue.run('a', () => Promise.resolve('yes'));
    await expect(bad).rejects.toThrow('no');
    expect(await good).toBe('yes');
    expect(await queue.run('b', () => Promise.resolve('again'))).toBe('again');
  });
});

describe('the login guard', () => {
  it('stops one address, slows down many, and never the one that has been in before', () => {
    let now = 0;
    const g = createLoginGuard(1, () => now);
    g.succeeded('Victim', '10.0.0.1');
    const one = Array.from({ length: 12 }, () => g.attempt('victim', '10.9.9.9'));
    expect(one.map((a) => a.wait > 0)).toEqual([...Array<boolean>(10).fill(false), true, true]);
    const many = Array.from({ length: 80 }, (_, i) => g.attempt('VICTIM', `10.1.${i}.1`));
    expect(many.every((a) => a.wait === 0)).toBe(true);
    expect(many.at(-1)!.delayMs).toBeGreaterThan(0);
    expect(g.attempt('victim', '10.0.0.1')).toEqual({ wait: 0, delayMs: 0 });
    expect(g.attempt('somebody', '10.1.1.1')).toEqual({ wait: 0, delayMs: 0 });
    now += 10 * 60_000;
    expect(g.attempt('victim', '10.8.8.8')).toEqual({ wait: 0, delayMs: 0 });
  });
  it('counts a whole /48 together, but not the neighbours of an IPv4 address', () => {
    const g = createLoginGuard(1, () => 0);
    const v6 = Array.from({ length: 100 }, (_, i) => g.admit(`2001:db8:7:${i.toString(16)}::/64`));
    expect(v6.filter((w) => w === 0)).toHaveLength(90);
    expect(g.admit('2001:db8:8:1::/64')).toBe(0);
    expect(Array.from({ length: 100 }, (_, i) => g.admit(`10.0.0.${i}`)).every((w) => w === 0)).toBe(true);
  });
});
