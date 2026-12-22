import { describe, expect, it, vi } from 'vitest';
import { createArrival, PATIENCE_AFTER_ERROR_MS, PATIENCE_MS } from '../src/game/arrival.ts';

function setup() {
  const s = { stage: 'building the world' as string | null, share: 0, hidden: false };
  const cover = { show: vi.fn(), hide: vi.fn() };
  const arrival = createArrival({ cover, stage: () => s.stage, share: () => s.share, hidden: () => s.hidden });
  let now = 0;
  return { s, cover, arrival, pass(ms: number) { for (const end = now + ms; now < end;) arrival.check(now += 1000); } };
}

describe('arrival', () => {
  it('says where it stopped when nothing moves for too long', () => {
    const t = setup();
    t.arrival.begin();
    t.pass(5000);
    t.s.stage = 'waiting for the server to let you in';
    t.pass(PATIENCE_MS - 2000);
    expect(t.cover.show).not.toHaveBeenCalled();
    t.pass(4000);
    expect(t.cover.show).toHaveBeenCalledOnce();
    expect(t.cover.show.mock.calls[0]![1]).toContain('waiting for the server to let you in');
  });

  it('is quicker and names the reason after an error', () => {
    const t = setup();
    t.arrival.begin();
    t.pass(2000);
    t.arrival.failed(new TypeError('no such buffer'));
    t.pass(PATIENCE_AFTER_ERROR_MS + 1000);
    expect(t.cover.show.mock.calls[0]![1]).toContain('TypeError: no such buffer');
  });

  it('slow but moving, hidden, or explained by somebody else: silent', () => {
    const t = setup();
    t.arrival.begin();
    for (let i = 0; i < 20; i++) { t.s.share += 0.05; t.pass(10_000); }
    t.s.hidden = true; t.pass(PATIENCE_MS * 3); t.s.hidden = false;
    t.s.stage = null; t.pass(PATIENCE_MS * 3);
    expect(t.cover.show).not.toHaveBeenCalled();
  });

  it('goes away when it does move after all, and never appears once inside', () => {
    const t = setup();
    t.arrival.begin();
    t.pass(PATIENCE_MS + 2000);
    expect(t.cover.show).toHaveBeenCalledOnce();
    t.s.stage = 'drawing the first picture'; t.pass(1000);
    expect(t.cover.hide).toHaveBeenCalledOnce();
    t.arrival.end();
    t.arrival.failed(new Error('later'));
    t.pass(PATIENCE_MS * 2);
    expect(t.cover.show).toHaveBeenCalledOnce();
  });
});
