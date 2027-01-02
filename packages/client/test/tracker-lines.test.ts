import { describe, expect, it } from 'vitest';
import { shareOut, shorten, type TrackLine } from '../src/ui/logic/trackerLines.ts';
import { taleLines } from '../src/ui/logic/trackerLines.ts';
import { TALES, goalCountOf, type TaleDef, type WireTale } from '@frontier/shared';

const line = (text: string, state: TrackLine['state'] = 'open', at = false): TrackLine => ({ text, count: '', state, at, have: 0 });
const px = (lines: number, whole: boolean): number => (whole ? 130 : 30 + lines * 17);

describe('the quests in the corner of the screen', () => {
  it('give up lines only when there is no room: the longest first, the followed one never, and names last', () => {
    const rows = [{ lines: 4, whole: true }, { lines: 4, whole: false }, { lines: 2, whole: false }, { lines: 3, whole: false }];
    expect(shareOut(rows, 1000, px)).toEqual([4, 4, 2, 3]);
    expect(shareOut(rows, 130 + 90 + 9 * 17 - 1, px)).toEqual([4, 3, 2, 3]);
    expect(shareOut(rows, 130 + 90 + 4 * 17, px)).toEqual([4, 2, 1, 1]);
    expect(shareOut(rows, 130 + 90, px)).toEqual([4, 0, 0, 0]);
    expect(shareOut(rows, 130 + 60, px)).toEqual([4, 0, 0]);
    // The followed one stands last in the list and the room is for hardly anything: it stays.
    expect(shareOut([{ lines: 3, whole: false }, { lines: 5, whole: true }], 10, px)).toEqual([0, 5]);
  });
  it('five of them with three goals each fit beside the map on a screen of 1366 by 768', () => {
    const rows = Array.from({ length: 5 }, (_, i) => ({ lines: 3, whole: i === 0 })), out = shareOut(rows, 768 - 177 - 224, px);
    expect(out.length).toBe(5); expect(out[0]).toBe(3); expect(Math.min(...out)).toBeGreaterThanOrEqual(1);
  });
  it('what is done goes first, then what comes later, and one is told how much more there is', () => {
    const all = [line('a', 'done'), line('b'), line('c', 'open', true), line('d', 'later'), line('e')];
    expect(shorten(all, 5)).toEqual({ lines: all, more: 0 });
    expect(shorten(all, 4).lines.map((l) => l.text)).toEqual(['b', 'c', 'd', 'e']); expect(shorten(all, 4).more).toBe(0);
    expect(shorten(all, 2)).toMatchObject({ lines: [{ text: 'b' }, { text: 'c' }], more: 2 }); expect(shorten(all, 1).lines[0]!.text).toBe('c');
  });
  it('every goal stands there, ticked when it is done, and at the end only whom to go back to', () => {
    for (const d of Object.values(TALES) as TaleDef[]) {
      const at = (share: number, status: WireTale['status']): TrackLine[] => taleLines({ id: d.id, status, parts: d.goals.map((g) => Math.floor(goalCountOf(g) * share)), goals: [] }, d, 'warrior');
      for (const l of [...at(0, 'active'), ...at(1, 'ready')]) { expect(l.text.length, d.id).toBeGreaterThan(3); expect(l.text, d.id).not.toMatch(/undefined/); }
      expect(at(0, 'active').length, d.id).toBeGreaterThan(0); expect(at(0, 'active').filter((l) => l.at).length, d.id).toBeLessThanOrEqual(1);
      const end = at(1, 'ready'); expect(end.filter((l) => l.state === 'back' || l.state === 'open').length, `${d.id} ${JSON.stringify(end)}`).toBe(1);
    }
  });
});
