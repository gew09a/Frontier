import { describe, expect, it } from 'vitest';
import { placeSound, EARSHOT, type Placed } from '../src/audio/space.ts';
import { createVoiceTable } from '../src/audio/voices.ts';

const req = (name: string, prio: number, now = 0, level = 1, dur = 1) => ({ name, prio, level, now, dur });

describe('voice table', () => {
  it('gives every request a voice while there is room, and takes voices back when sounds end', () => {
    const t = createVoiceTable(4);
    for (let i = 0; i < 4; i++) expect(t.request(req(`s${i}`, 2))).toMatchObject({ slot: i, stole: false });
    expect(t.active(0.5)).toBe(4);
    expect(t.request(req('late', 1, 1.01))).toMatchObject({ stole: false });
  });

  it('steals the least important voice for something that matters more', () => {
    const t = createVoiceTable(3);
    t.request(req('slam', 5)); const step = t.request(req('step', 0))!; t.request(req('hit', 3));
    const g = t.request(req('interrupt', 5, 0.1))!;
    expect(g).toMatchObject({ slot: step.slot, stole: true });
  });

  it('never cuts something more important, nor an equal', () => {
    const t = createVoiceTable(2);
    t.request(req('a', 4)); t.request(req('b', 4));
    expect(t.request(req('step', 0))).toBeNull();
    expect(t.request(req('c', 4))).toBeNull();
    expect(t.request(req('d', 5))).not.toBeNull();
  });

  it('prefers to cut what is quiet or nearly over', () => {
    const t = createVoiceTable(2);
    t.request(req('near', 3, 0, 1)); const far = t.request(req('far', 3, 0, 0.1))!;
    expect(t.request(req('x', 3, 0.1, 1))!.slot).toBe(far.slot);
    const u = createVoiceTable(2);
    const old = u.request(req('old', 3, 0, 1, 1))!; u.request(req('new', 3, 0.8, 1, 1));
    expect(u.request(req('x', 3, 0.9, 1))!.slot).toBe(old.slot);
  });

  it('thins ten identical hits in one frame instead of adding them up', () => {
    const t = createVoiceTable(30);
    const grants = Array.from({ length: 10 }, () => t.request(req('hit', 3))).filter((g) => g !== null);
    expect(grants).toHaveLength(4);
    const sum = grants.reduce((a, g) => a + g.gain, 0);
    expect(sum).toBeLessThan(2.5);
    expect(new Set(grants.map((g) => g.delay)).size).toBe(4);
    expect(Math.max(...grants.map((g) => g.delay))).toBeLessThan(0.05);
    // The next swing is a new event.
    expect(t.request(req('hit', 3, 0.3))).toMatchObject({ gain: 1, delay: 0 });
  });

  it('spends no voice on what cannot be heard', () => {
    const t = createVoiceTable(4);
    expect(t.request(req('far', 2, 0, 0.005))).toBeNull();
    t.release(0);
    expect(t.active(0)).toBe(0);
  });
});

describe('placement', () => {
  const p: Placed = { level: 0, pan: 0, cutoff: 0 };
  it('gets quieter and duller with distance and silent out of earshot', () => {
    let last = Infinity, cut = Infinity;
    for (const d of [0, 2, 5, 10, 20, 35, 50]) { placeSound(0, 0, d, 1, 0, 11, p); expect(p.level).toBeLessThanOrEqual(last); expect(p.cutoff).toBeLessThanOrEqual(cut); last = p.level; cut = p.cutoff; }
    expect(placeSound(0, 0, EARSHOT + 1, 1, 0, 11, p).level).toBe(0);
    expect(placeSound(0, 0, 12.5, 1, 0, 11, p).level).toBeCloseTo(0.5, 1);
  });
  it('pans by the camera, never hard, and not at all for what is on top of me', () => {
    expect(placeSound(10, 0, 0, 1, 0, 11, p).pan).toBeGreaterThan(0.6);
    expect(placeSound(10, 0, 0, -1, 0, 11, p).pan).toBeLessThan(-0.6);
    expect(Math.abs(placeSound(0, 0, 10, 1, 0, 11, p).pan)).toBeLessThan(1e-9);
    expect(placeSound(0.5, 0, 0, 1, 0, 11, p).pan).toBeLessThan(0.1);
    for (let a = 0; a < 6.3; a += 0.3) expect(Math.abs(placeSound(Math.cos(a) * 40, 0, Math.sin(a) * 40, 1, 0, 11, p).pan)).toBeLessThan(0.75);
  });
});
