import { describe, expect, it } from 'vitest';
import { createWayBack, MOST_TRIES } from '../src/game/wayBack.ts';

/** One tab, and its pages one after the other. */
const tab = () => { const m = new Map<string, string>(); return { page: () => createWayBack(() => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: (k) => { m.delete(k); } })), empty: () => m.size === 0 }; };

describe('the way back into the world', () => {
  it('is open to whoever was in it when the page went, and to nobody else', () => {
    const t = tab(), first = t.page(); expect(first.take()).toBe(false);
    first.arrived(); first.leaving(true, true);
    const next = t.page(); expect(next.take()).toBe(true); expect(t.empty()).toBe(true); expect(next.take(), 'asked once').toBe(false);
    // At his characters: he has left the world himself.
    next.leaving(false, false); expect(t.page().take()).toBe(false);
  });
  it('stays open for a hand that slips again before he has got there', () => {
    const t = tab(); t.page().leaving(true, true);
    const second = t.page(); expect(second.take()).toBe(true); second.leaving(false, true);
    const third = t.page(); expect(third.take()).toBe(true); third.arrived(); third.leaving(true, true);
    expect(t.page().take()).toBe(true);
  });
  it('stays open when the page goes before anybody has asked who he is', () => {
    const t = tab(); t.page().leaving(true, true);
    t.page().leaving(false, false); expect(t.page().take()).toBe(true);
  });
  it('is no trap for a machine that never gets there: then he can ask for less of a picture', () => {
    const t = tab(); t.page().leaving(true, true); let pages = 0;
    for (;;) { const p = t.page(); if (!p.take()) break; pages++; p.leaving(false, true); expect(pages).toBeLessThan(10); }
    expect(pages).toBe(MOST_TRIES);
    // Nor for whoever reloads the page on his very first way in.
    const u = tab(), p = u.page(); p.take(); p.leaving(false, true); expect(u.page().take()).toBe(false);
  });
  it('is simply not there where the browser keeps nothing', () => {
    const p = createWayBack(() => { throw new Error('blocked'); }); p.mark(); p.leaving(true, true); expect(p.take()).toBe(false);
  });
});
