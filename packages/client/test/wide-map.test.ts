import { DUNGEONS, type DungeonDef } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { DEF } from '../../shared/test/valley.ts';
import { HALL_K, hallSheet } from '../src/ui/map/hallPaper.ts';
import { hallPages, pageWith } from '../src/ui/map/widePaper.ts';

/** The plan of a dungeon with land in it (ui/map/widePaper.ts). Without a canvas the land is one plain colour; everything else is the same. */
(DUNGEONS as Record<string, DungeonDef>).drowned_abbey = { ...DEF, sheets: [{ id: 'low', name: 'The Valley', rooms: ['valley', 'terrace', 'house', 'walk'] }, { id: 'far', name: 'Beyond the Mere', rooms: ['far', 'tower'] }] };

describe('the plan of a wide dungeon', () => {
  it('has a page for each part, and opens at the one somebody is in', () => {
    expect(hallPages('drowned_abbey').map((p) => p.name)).toEqual(['The Valley', 'Beyond the Mere']); expect(pageWith('drowned_abbey', 'tower').id).toBe('far'); expect(pageWith('drowned_abbey', undefined).id).toBe('low');
    expect(hallSheet('drowned_abbey', 'terrace')).toBe(hallSheet('drowned_abbey', 'house')); expect(hallSheet('drowned_abbey', 'far')).not.toBe(hallSheet('drowned_abbey', 'house'));
  });
  it('is only as large as what is on it, and in one measure with every other', () => {
    const s = hallSheet('drowned_abbey', 'far'), a = s.to(60, -80), b = s.to(130, -58); expect(b.x - a.x).toBeCloseTo(70 * HALL_K, 5); expect(a.x).toBeGreaterThan(0); expect(b.x).toBeLessThan(s.w); expect(s.w).toBeLessThan(90 * HALL_K);
  });
  it('writes a name where the place is, and not where another one lies in it', () => {
    const s = hallSheet('drowned_abbey', 'valley'), at = (r: string): [number, number] => { const m = s.middle(r), o = s.to(0, 0); return [(m.x - o.x) / HALL_K, (m.y - o.y) / HALL_K]; };
    const [hx, hz] = at('house'); expect(hx).toBeGreaterThan(18); expect(hx).toBeLessThan(30); expect(hz).toBeGreaterThan(-40); expect(hz).toBeLessThan(-28);
    expect(at('valley')[0]).toBeGreaterThan(-18); expect(at('terrace')[0]).toBeLessThan(-18);
  });
  it('is dark but for what one has seen', () => {
    const s = hallSheet('drowned_abbey', 'valley'), open = (seen: string[]): number => s.veil!(new Set(seen)).split('is-open').length - 1; expect(open([])).toBe(0); expect(open(['house'])).toBe(1); expect(open(['house', 'tower'])).toBe(1); expect(open(['valley', 'terrace', 'house', 'walk'])).toBeGreaterThan(3);
    expect(decodeURIComponent(s.image)).toContain('<clipPath id="ground">');
  });
});
