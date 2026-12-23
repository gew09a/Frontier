import { describe, expect, it } from 'vitest';
import { AREA_IDS, VALE_BOUNDS, areaReach, AREAS, LAKE, VALE_PERSON_IDS as PERSON_IDS, TOWN, VALE_STRUCTURES } from '@frontier/shared';
import { drawBuildings } from '../src/ui/map/buildings.ts';
import { areaOf, contours, smoothLoop } from '../src/ui/map/contour.ts';
import { areaAtGoal, areaPoint, fogRing, isKeptFree, namePoint, peaks, personPoint, spread, townsfolk, toVale, VALE_H, VALE_W, washOf } from '../src/ui/map/valeGeometry.ts';
import { valePaper } from '../src/ui/map/valePaper.ts';

const inside = (p: { x: number; y: number }, margin = 0) => p.x >= margin && p.y >= margin && p.x <= VALE_W - margin && p.y <= VALE_H - margin;

describe('lines around the ground', () => {
  const disc = (cx: number, cy: number, r: number) => (i: number, j: number) => r - Math.hypot(i - cx, j - cy);
  it('closes one line around a disc, of the right size', () => {
    const l = contours(24, 24, disc(12, 11, 6), 0);
    expect(l).toHaveLength(1);
    expect(areaOf(l[0]!)).toBeGreaterThan(Math.PI * 36 * 0.93);
    expect(areaOf(l[0]!)).toBeLessThan(Math.PI * 36 * 1.02);
    for (const p of l[0]!) expect(Math.abs(Math.hypot(p.x - 12, p.y - 11) - 6)).toBeLessThan(0.15);
  });
  it('closes at the edge of the grid, and keeps two patches apart', () => {
    expect(contours(10, 10, disc(0, 0, 4), 0)).toHaveLength(1);
    expect(contours(30, 12, (i, j) => Math.max(disc(6, 6, 3)(i, j), disc(22, 6, 3)(i, j)), 0)).toHaveLength(2);
    expect(contours(6, 6, () => 0, 1)).toEqual([]);
    expect(contours(6, 6, () => 2, 1)).toHaveLength(1);
  });
  it('makes a hole of its own', () => { expect(contours(24, 24, (i, j) => Math.min(disc(12, 12, 9)(i, j), -disc(12, 12, 4)(i, j)), 0)).toHaveLength(2); });
  it('writes a path that ends where it began', () => { expect(smoothLoop([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }])).toMatch(/^M0 0C.*z$/); });
});

/** As printed: half the width of a name, about. */
const half = (id: (typeof AREA_IDS)[number]) => AREAS[id].name.replace(/^The /, '').length * 3.9;

describe('the map of Briarvale', () => {
  it('has north at the top and west at the left', () => {
    expect(areaPoint('thornkeep').y).toBeLessThan(areaPoint('larkwell').y);
    expect(areaPoint('candlepit').x).toBeLessThan(areaPoint('stillmere').x);
    expect(toVale(-320, -320)).toEqual({ x: 0, y: 0 });
  });
  it('writes every name on the sheet, and none across another', () => {
    for (const a of AREA_IDS) {
      const p = namePoint(a), w = half(a);
      expect(p.x - w, a).toBeGreaterThan(6);
      expect(p.x + w, a).toBeLessThan(VALE_W - 6);
      expect(p.y + 28, a).toBeLessThan(VALE_H);
      for (const b of AREA_IDS) if (a < b) { const q = namePoint(b); expect(Math.abs(p.y - q.y) > 27 || Math.abs(p.x - q.x) > w + half(b), `${a} and ${b}`).toBe(true); }
    }
  });
  it('covers an unknown place, and stays on the sheet', () => {
    for (const id of AREA_IDS) { const ring = fogRing(id), c = areaPoint(id); expect(ring.every((p) => inside(p, 12))).toBe(true); if (c.x > 110 && c.x < 530 && c.y > 110 && c.y < 530 && id !== 'larkwell') for (const p of ring) { const k = areaReach(id, p.x + VALE_BOUNDS.minX, p.y + VALE_BOUNDS.minZ); expect(k).toBeGreaterThan(0.87); expect(k).toBeLessThan(1.25); } }
  });
  it('finds the lake where it lies', () => {
    const l = washOf('lake'), c = toVale(LAKE.x, LAKE.z);
    expect(l).toHaveLength(1);
    expect(areaOf(l[0]!)).toBeGreaterThan(Math.PI * LAKE.rx * LAKE.rz * 0.85);
    for (const p of l[0]!) expect(Math.hypot((p.x - c.x) / LAKE.rx, (p.y - c.y) / LAKE.rz)).toBeLessThan(1.25);
  });
  it('keeps trees and mountains off names, walls and the rose', () => {
    expect(isKeptFree(toVale(TOWN.x, TOWN.z))).toBe(true);
    for (const id of AREA_IDS) expect(isKeptFree(namePoint(id))).toBe(true);
    expect(isKeptFree(toVale(80, -60))).toBe(false);
    for (const p of peaks()) expect(inside(p)).toBe(true);
    expect(peaks().length).toBeGreaterThan(30);
  });
  it('knows which area a goal means', () => {
    expect(areaAtGoal(AREAS.webwood.x, AREAS.webwood.z)).toBe('webwood');
    expect(areaAtGoal(AREAS.thornkeep.x, AREAS.thornkeep.z - 40)).toBe('thornkeep');
  });
  it('moves marks apart that would hide each other, and no further than it must', () => {
    const far = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
    expect(spread(far, 20)).toEqual(far);
    const out = spread([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 5 }, { x: 0, y: 0 }], 20);
    for (let i = 0; i < out.length; i++) for (let k = 0; k < i; k++) expect(Math.hypot(out[i]!.x - out[k]!.x, out[i]!.y - out[k]!.y)).toBeGreaterThan(18.5);
    const town = spread(townsfolk.map(personPoint), 11);
    town.forEach((p, i) => { const q = personPoint(townsfolk[i]!); expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(9); });
  });
  it('has everybody on the sheet', () => { for (const id of PERSON_IDS) expect(inside(personPoint(id), 10), id).toBe(true); });
  it('draws the whole of it as one well-formed picture', () => {
    for (const plain of [false, true]) {
      const svg = decodeURIComponent(valePaper(plain).slice(5, -2).replace(/^data:image\/svg\+xml,/, ''));
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(svg.match(/<g[ >]/g)!.length).toBe(svg.match(/<\/g>/g)!.length);
      expect(svg.length).toBeLessThan(plain ? 190_000 : 460_000);
    }
    expect(drawBuildings(VALE_STRUCTURES, toVale)).not.toMatch(/NaN/);
  });
});
