import { describe, expect, it } from 'vitest';
import { FCT_LIFE, fctPose, LANE_PX, LaneBook, type FctPose } from '../src/ui/logic/fct.ts';
import { MAX_LIFT, plateFade, sortPlates, stackPlates, type PlateBox } from '../src/ui/logic/plates.ts';

const plate = (x: number, y: number, o: Partial<PlateBox> = {}): PlateBox => ({ x, y, w: 140, h: 31, foot: 20, pinned: false, kept: false, lift: 0, crammed: false, ...o });
const span = (p: PlateBox) => { const b = p.y - p.lift - p.foot; return [b - p.h, b] as const; };
const overlap = (a: PlateBox, b: PlateBox) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && span(a)[0] < span(b)[1] && span(a)[1] > span(b)[0];
const solve = (list: PlateBox[]) => { const order = [...list]; sortPlates(order); stackPlates(order); return order; };

describe('nameplate stacking', () => {
  it('leaves plates alone when nothing overlaps', () => {
    expect(solve([plate(100, 300), plate(400, 300), plate(100, 200)]).every((p) => p.lift === 0)).toBe(true);
  });
  it('separates a melee pile without moving my target', () => {
    const pile = [plate(500, 300), plate(520, 306), plate(480, 296, { pinned: true, w: 182, h: 43 }), plate(560, 312, { foot: -4, h: 55 }), plate(450, 304)];
    const out = solve(pile);
    for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) expect(overlap(out[i]!, out[j]!)).toBe(false);
    expect(pile[2]!.lift).toBe(0);
  });
  it('gives up on separation rather than sending a plate across the screen', () => {
    const out = solve(Array.from({ length: 14 }, () => plate(500, 400)));
    expect(Math.max(...out.map((p) => p.lift))).toBe(MAX_LIFT);
  });
  it('leaves out names there is no room for, but never the ones that count', () => {
    const party = Array.from({ length: 3 }, (_, i) => plate(500, 300 - i * 12, { kept: true })), out = solve([...Array.from({ length: 20 }, (_, i) => plate(500 + (i % 3) * 8, 400 - i)), ...party]);
    const shown = out.filter((p) => !p.crammed && !p.kept);
    expect(shown.length).toBeGreaterThan(4); expect(out.some((p) => p.crammed)).toBe(true); expect(party.some((p) => p.crammed)).toBe(false);
    for (const [i, p] of shown.entries()) for (const q of shown.slice(0, i)) expect(overlap(p, q)).toBe(false);
  });
  it('keeps the stacking order while two enemies jostle', () => {
    const a = plate(500, 300), b = plate(500, 290);
    const order = [a, b];
    sortPlates(order);
    b.y = 304;
    sortPlates(order);
    expect(order[0]).toBe(a);
    b.y = 320;
    sortPlates(order);
    expect(order[0]).toBe(b);
  });
  it('fades with distance', () => {
    expect([plateFade(5), plateFade(32), plateFade(60)]).toEqual([1, 0.5, 0]);
  });
});

describe('floating numbers', () => {
  it('hands out separate lanes from the middle outwards, and reuses them once free', () => {
    const b = new LaneBook();
    expect([b.take(0, 800), b.take(10, 810), b.take(20, 820), b.take(30, 830)]).toEqual([0, 1, -1, 2]);
    expect(b.take(805, 1600)).toBe(0);
  });
  it('gives crits two free neighbouring lanes', () => {
    const b = new LaneBook();
    b.take(0, 800);
    const lane = b.take(0, 800, 2);
    expect([lane, lane + 1]).not.toContain(0);
  });
  it('never runs out, however many hits land', () => {
    const b = new LaneBook();
    for (let i = 0; i < 40; i++) expect(Math.abs(b.take(i, 1000 + i))).toBeLessThanOrEqual(3);
  });
  it('keeps numbers in different lanes apart for their whole flight', () => {
    const a: FctPose = { x: 0, y: 0, scale: 1, alpha: 1 }, c: FctPose = { ...a };
    const life = FCT_LIFE.direct;
    // Same owner, second hit 0..400 ms after the first. 17 px is the ink height of a normal number.
    for (let delay = 0; delay <= 400; delay += 50) {
      for (let ms = delay + 170; ms < life; ms += 25) {
        fctPose(ms / life, life, 1, 0, 1, false, false, a);
        fctPose((ms - delay) / life, life, 1, 1, 1, false, false, c);
        expect(a.y - c.y).toBeGreaterThan(17);
        expect(a.y - c.y).toBeLessThan(LANE_PX + 12);
      }
    }
  });
  it('punches crits in, and does not when calm', () => {
    const p: FctPose = { x: 0, y: 0, scale: 1, alpha: 1 };
    const peak = (calm: boolean) => Math.max(...Array.from({ length: 60 }, (_, i) => fctPose(i / 60, 1350, 1, 0, 2, true, calm, p).scale));
    expect(peak(false)).toBeGreaterThan(1.4);
    expect(peak(true)).toBe(1);
  });
});
