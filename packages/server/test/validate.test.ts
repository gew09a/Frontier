import { describe, expect, it } from 'vitest';
import { MAX_MESSAGE_BYTES, createValidator, type Verdict } from '../src/net/validate.ts';

const buf = (v: unknown): Buffer => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v));
const code = (v: Verdict): string => (v.ok ? 'ok' : v.code);

describe('validation layer', () => {
  it('passes well-formed intents through, typed and trimmed', () => {
    const v = createValidator(0);
    expect(v.check(buf({ t: 'chat', text: '  hi  ' }), false, 0)).toStrictEqual({ ok: true, msg: { t: 'chat', text: 'hi' } });
    expect(v.strikes).toBe(0);
  });

  it('names what is wrong and counts a strike for each', () => {
    const v = createValidator(0);
    expect(code(v.check(buf('{"t":'), false, 0))).toBe('json');
    expect(code(v.check(buf(''), false, 0))).toBe('json');
    expect(code(v.check(buf({ t: 'target', id: 'four' }), false, 0))).toBe('schema');
    expect(code(v.check(buf({ t: 'stopCast', damage: 9999 }), false, 0))).toBe('schema');
    expect(code(v.check(buf({ t: 'chat', text: 'x'.repeat(MAX_MESSAGE_BYTES) }), false, 0))).toBe('size');
    expect(code(v.check(buf({ t: 'stopCast' }), true, 0))).toBe('binary');
    expect(v.strikes).toBe(6);
  });

  it('kicks after repeated garbage, but forgives rare mistakes', () => {
    const v = createValidator(0);
    let kicked = 0;
    for (let i = 1; i <= 20 && !kicked; i++) { const r = v.check(buf('nope'), false, 0); if (!r.ok && r.kick) kicked = i; }
    expect(kicked).toBe(12);
    const patient = createValidator(0);
    for (let i = 0; i < 200; i++) expect(patient.check(buf('nope'), false, i * 5000)).toMatchObject({ kick: false });
  });

  it('lets a party point at places, but not everywhere and not all the time', () => {
    const v = createValidator(0), mark = (cmd: object, now = 0): string => code(v.check(buf({ t: 'partyMark', cmd }), false, now)), at = { zone: 'continent', x: 10.5, z: -4000 };
    expect(mark({ k: 'ping', ...at, x: 1e9 })).toBe('schema');
    expect(mark({ k: 'ping', ...at, zone: 'nowhere' })).toBe('schema');
    expect(mark({ k: 'way', ...at, who: 'somebody else' })).toBe('schema');
    expect([0, 1, 2, 3, 4, 5, 6].map((i) => mark(i % 2 ? { k: 'unway' } : { k: 'ping', ...at }))).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'rate']);
    expect([mark({ k: 'way', ...at }, 500), mark({ k: 'way', ...at }, 500)]).toEqual(['ok', 'rate']);
    // Whoever has pointed too often can still talk.
    expect(code(v.check(buf({ t: 'party', cmd: { k: 'say', text: 'there' } }), false, 500))).toBe('ok');
  });

  it('limits each message type separately and refills over time', () => {
    const v = createValidator(0);
    const chat = (now: number): string => code(v.check(buf({ t: 'chat', text: 'hi' }), false, now));
    expect([0, 1, 2, 3, 4, 5].map(() => chat(0))).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'rate']);
    expect(code(v.check(buf({ t: 'stopCast' }), false, 0))).toBe('ok');
    expect(chat(1000)).toBe('ok');
    expect(chat(1000)).toBe('rate');
  });

  it('never rejects an honest 60 messages/s client, even after a 3 s network stall', () => {
    const v = createValidator(0);
    const input = buf({ t: 'input', c: [[1, 0, 1, 0, 0]] });
    for (let i = 0; i < 600; i++) expect(code(v.check(input, false, i * (1000 / 60)))).toBe('ok');
    for (let i = 0; i < 180; i++) expect(code(v.check(input, false, 13_000))).toBe('ok');
  });

  it('never kicks someone for holding a key down, it just ignores the surplus', () => {
    const v = createValidator(0);
    let passed = 0;
    for (let i = 0; i < 30 * 60; i++) {
      const r = v.check(buf({ t: 'loot', id: 4 }), false, (i * 1000) / 30);
      if (r.ok) passed++; else expect(r).toMatchObject({ code: 'rate', kick: false });
    }
    expect(passed).toBeLessThan(5 * 60 + 15);
    expect(v.strikes).toBe(0);
  });

  it('kicks a flood quickly', () => {
    const v = createValidator(0);
    let n = 0;
    for (; n < 5000; n++) { const r = v.check(buf({ t: 'ping', c: 1 }), false, n * 0.1); if (!r.ok && r.kick) break; }
    expect(n).toBeLessThan(400);
  });
});
