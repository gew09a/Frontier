import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createConnection, type ConnectionStatus } from '../src/net/Connection.ts';

/** A line that says what it is told to and nothing else: no close, however dead it is. */
class Wire { static all: Wire[] = []; static readonly OPEN = 1; readyState = 0; closed = false; onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { reason: string }) => void; constructor() { Wire.all.push(this); } send() {} close() { this.closed = true; } up() { this.readyState = 1; this.onopen!(); } says(t = 'snap') { this.onmessage!({ data: JSON.stringify({ t }) }); } }

describe('the line to the server', () => {
  const said: ConnectionStatus[] = [], c = () => createConnection('ws://x', { onOpen() {}, onMessage() {}, onStatus: (s) => { said.push(s); } });
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('WebSocket', Wire); Wire.all.length = 0; said.length = 0; });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('is given up when nothing has come for eight seconds, and a new one is asked for', () => {
    c().open(); const [old] = Wire.all as [Wire]; old.up(); old.says('welcome'); expect(said).toEqual(['connecting', 'open']);
    for (let i = 0; i < 30; i++) { vi.advanceTimersByTime(900); old.says(); } expect(said.at(-1)).toBe('open');
    vi.advanceTimersByTime(9000); expect(said).toContain('reconnecting'); expect(old.closed).toBe(true); expect(Wire.all.length).toBeGreaterThan(1);
    // What the dead one says after all is of no interest, and the new one is on.
    const next = Wire.all.at(-1)!; next.up(); next.says('welcome'); old.onclose!({ reason: '' }); expect(said.at(-1)).toBe('open'); expect(Wire.all.at(-1)).toBe(next);
  });

  it('is not given up by a page that has stood still itself, nor while somebody is still being let in, nor after one has left', () => {
    const line = c(); line.open(); const w = Wire.all[0]!; w.up(); vi.advanceTimersByTime(30_000); expect(said).toEqual(['connecting', 'open']);
    w.says('welcome');
    // Half a minute of a frozen page is one look, and then what was waiting comes.
    vi.setSystemTime(Date.now() + 30_000); vi.advanceTimersByTime(1000); w.says(); vi.advanceTimersByTime(5000); expect(said.at(-1)).toBe('open');
    line.close(); vi.advanceTimersByTime(60_000); expect(said.at(-1)).toBe('closed'); expect(Wire.all).toHaveLength(1);
  });
});
