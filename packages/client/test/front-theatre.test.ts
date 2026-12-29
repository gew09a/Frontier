import { describe, expect, it } from 'vitest';
import { FRONT_PLAN, landOf } from '@frontier/shared/frontline';
import { acrossWay, boxOf, frontLines, groundsOf, type Grid, type Side } from '../src/ui/frontline/theatre.ts';

const grid: Grid = { n: 257, lo: -5120, step: 40 }, first = FRONT_PLAN.lands[0]!, second = FRONT_PLAN.lands[1]!;
/** The first land lies south of the mountains, the second one north of them. */
const owner = groundsOf(grid, (i) => (grid.lo + Math.floor(i / grid.n) * grid.step > -1200 ? first.id : second.id));
const point = (x: number, z: number): number => Math.round((z - grid.lo) / grid.step) * grid.n + Math.round((x - grid.lo) / grid.step);

describe('the front on the map', () => {
  it('gives every point to the nearest place of its own land, and what is far from all of them to nobody', () => {
    for (const [k, n] of FRONT_PLAN.nodes.entries()) expect(owner[point(n.x, n.z)], n.name).toBe(k);
    expect(owner[point(4000, 4000)]).toBe(-1);
    for (let i = 0; i < owner.length; i += 7) if (owner[i]! >= 0) expect(landOf(FRONT_PLAN.nodes[owner[i]!]!.id)).toBe(grid.lo + Math.floor(i / grid.n) * grid.step > -1200 ? first.id : second.id);
  });
  it('runs between ours and theirs, through a gate as well, and nowhere when all is one side\'s', () => {
    const line = (ours: (id: string) => boolean): (readonly [number, number])[][] => { const side = FRONT_PLAN.nodes.map((n): Side => (ours(n.id) ? 1 : 2)); return frontLines(grid, (i) => (owner[i]! < 0 ? 0 : side[owner[i]!]!)); };
    expect(line(() => true)).toEqual([]); expect(line(() => false)).toEqual([]);
    const lone = line((id) => id === first.nodes[0]!.id); expect(lone.length).toBeGreaterThan(0);
    // Every point of it is about as far from the one side as from the other.
    for (const [x, z] of lone.flat()) { const d = (ours: boolean): number => Math.min(...first.nodes.filter((n) => (n === first.nodes[0]) === ours).map((n) => Math.hypot(n.x - x, n.z - z))); expect(Math.abs(d(true) - d(false))).toBeLessThan(90); }
  });
  it('lies across a gate where the two grounds do not touch', () => { const [a, m, b] = acrossWay(first.gates[0]!.points) as [readonly [number, number], readonly [number, number], readonly [number, number]]; expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(260, 0); expect(first.gates[0]!.points).toContainEqual(m); });
  it('knows how much room a land takes', () => { const b = boxOf([second.id]); for (const n of second.nodes) expect(Math.abs(n.x - b.x) <= b.w / 2 && Math.abs(n.z - b.z) <= b.h / 2).toBe(true); expect(boxOf([first.id, second.id]).h).toBeGreaterThan(b.h + 1000); });
});
