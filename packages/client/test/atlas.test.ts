// @vitest-environment node
// @ts-expect-error node types are not part of the client build
import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { installLand, type Land } from '@frontier/shared';
import { EXITS, FRONT_PLAN, HAUNTS, groundOf, groundsFor, outside, type NodeId, type Phases } from '@frontier/shared/frontline';
import { CONTINENT_SHEET, MOST, between, closer, fromX, fromY, keepIn, stepOf, toX, toY, wholeContinent, wholeZone, zoneShare, type Eye, type Hole } from '../src/ui/atlas/camera.ts';
import { frontOf, smooth } from '../src/ui/atlas/ink.ts';
import { setNames, type Tag } from '../src/ui/atlas/labels.ts';
import { roundSteps } from '../src/ui/atlas/round.ts';
import { spread, type Continent } from '../src/ui/atlas/sheets.ts';
import { EXIT_TO, HOME_ZONE, ZONE_LINES } from '../src/ui/atlas/words.ts';
import { frontRuns } from '../src/ui/frontline/theatre.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(dir: URL): Land };
const LAND = new URL('../../shared/assets/frontline/', import.meta.url), SHEETS = new URL('../src/ui/atlas/sheets/', import.meta.url), json = <T>(u: URL): T => JSON.parse(readFileSync(u, 'utf8')) as T;
const land = readLand(LAND); installLand(land);
const hole: Hole = { w: 1440, h: 800, pad: 292 }, continent = json<Continent>(new URL('continent.json', SHEETS));

describe('looking at the map', () => {
  it('leaves what lies under the pointer where it is', () => {
    const e = closer({ x: 400, z: -900, k: wholeZone(hole).k * 2 }, hole, 1.4, 700, 300), was: Eye = { x: 400, z: -900, k: wholeZone(hole).k * 2 }, x = fromX(was, hole, 700), z = fromY(was, hole, 300);
    expect(toX(e, hole, x)).toBeCloseTo(700, 5); expect(toY(e, hole, z)).toBeCloseTo(300, 5);
    // And at every moment on the way there.
    for (const t of [0.2, 0.5, 0.9]) { const m = between(was, e, t); expect(toX(m, hole, x)).toBeCloseTo(700, 4); expect(toY(m, hole, z)).toBeCloseTo(300, 4); }
  });
  it('stays within the sheet and within reason', () => {
    const far = keepIn({ x: 90000, z: -90000, k: 1 }, hole); expect(far.k).toBeCloseTo(wholeZone(hole).k * MOST, 9); expect(Math.abs(far.x)).toBeLessThan(5000); expect(Math.abs(far.z)).toBeLessThan(4400);
    expect(keepIn({ x: 5, z: 5, k: 0.0001 }, hole).k).toBe(wholeZone(hole).k);
  });
  it('fills the window with the continent, whatever its shape', () => {
    for (const [w, h] of [[1440, 800], [1265, 690], [900, 800]] as const) { const o = { w, h, pad: 0 }, e = wholeContinent(o), s = CONTINENT_SHEET; expect(toX(e, o, s.x0)).toBeLessThanOrEqual(0.01); expect(toX(e, o, s.x1)).toBeGreaterThanOrEqual(w - 0.01); expect(toY(e, o, s.z0)).toBeLessThanOrEqual(0.01); expect(toY(e, o, s.z1)).toBeGreaterThanOrEqual(h - 0.01); }
  });
  it('shows more the closer one comes, and one map or the other', () => {
    const all = wholeZone(hole).k; expect([1, 2, 4].map((k) => stepOf(all * k, hole))).toEqual([0, 1, 2]);
    expect(zoneShare(all, hole)).toBe(1); expect(zoneShare(wholeContinent({ ...hole, pad: 0 }).k, hole)).toBe(0);
  });
});

describe('names on the map', () => {
  const tag = (x: number, y: number, more: Partial<Tag> = {}): Tag => ({ x, y, r: 10, w: 80, h: 15, rank: 1, ...more }), box = (t: Tag, s: { dx: number; dy: number }): number[] => [t.x + s.dx, t.y + s.dy, t.x + s.dx + t.w, t.y + s.dy + t.h];
  it('never lie on one another', () => {
    const tags = Array.from({ length: 24 }, (_, i) => tag(100 + (i % 6) * 47, 100 + Math.floor(i / 6) * 31, { rank: i })), at = setNames(tags), boxes = tags.flatMap((t, i) => (at[i] ? [box(t, at[i]!)] : []));
    expect(boxes.length).toBeGreaterThan(4); for (const [i, a] of boxes.entries()) for (const b of boxes.slice(0, i)) expect(a[0]! < b[2]! && b[0]! < a[2]! && a[1]! < b[3]! && b[1]! < a[3]!).toBe(false);
  });
  it('give way by rank, but for those that have to be there', () => {
    const one = tag(100, 100, { rank: 9 }), wall = [{ x0: -400, y0: -400, x1: 900, y1: 900 }];
    expect(setNames([one], wall)).toEqual([null]); expect(setNames([{ ...one, must: true }], wall)[0]).not.toBeNull();
  });
  it('keep off a road beside them, and are left out where it runs all through them', () => {
    const road = Array.from({ length: 40 }, (_, i) => [100 + i * 4, 100] as const); expect(setNames([tag(100, 100)], [], road, 4)[0]!.side).toBe('left');
    const all = [-14, 0, 14].flatMap((y) => Array.from({ length: 80 }, (_, i) => [i * 4 - 60, 100 + y * 1.4] as const)); expect(setNames([tag(100, 100)], [], all, 4)).toEqual([null]);
  });
});

describe('the painted sheets', () => {
  // The land has been made anew: run scripts/worldgen/atlas (docs/FRONTLINE.md, "The map") and this holds again.
  it('show the land as it is', () => { expect(json<{ land: string }>(new URL('zone.json', SHEETS)).land).toBe(json<{ hash: string }>(new URL('land.json', LAND)).hash); });
  it('are small enough to be fetched when somebody opens the map', () => { for (const f of ['saltmouth.webp', 'saltmouth-land.webp', 'saltmouth-00.webp', 'saltmouth-01.webp', 'saltmouth-10.webp', 'saltmouth-11.webp', 'continent.webp', 'continent.json']) expect(statSync(new URL(f, SHEETS)).size, f).toBeLessThan(400 * 1024); });
  it('know thirty zones, each with a line of plain words', () => {
    expect(continent.zones.map((z) => z.name).sort()).toEqual(Object.keys(ZONE_LINES).sort()); expect(continent.zones).toHaveLength(30); expect(continent.zones.some((z) => z.name === HOME_ZONE)).toBe(true);
    for (const [name, line] of Object.entries(ZONE_LINES)) { expect(line.split(' ').length, name).toBeLessThanOrEqual(14); expect(line, name).toMatch(/^[A-Z].*\.$/); }
  });
  it('say of every road out where it leads', () => { for (const e of EXITS) expect(continent.zones.map((z) => z.name), e.id).toContain(EXIT_TO[e.id]!.zone); });
  it('have the zone where the continent has it: every place of ours lies in it', () => {
    const rings = continent.zones.find((z) => z.name === HOME_ZONE)!.rings, inside = (x: number, z: number): boolean => rings.some((r) => { let on = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const xi = r[i]! * 10, zi = r[i + 1]! * 10, xj = r[j]! * 10, zj = r[j + 1]! * 10; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) on = !on; } return on; });
    const out = FRONT_PLAN.nodes.filter((n) => !inside(n.x, n.z)); expect(out.map((n) => n.name)).toEqual([]); for (const q of HAUNTS) expect(inside(q.x, q.z), q.name).toBe(true);
  });
});

describe('whose ground it is', () => {
  it('gives every point of the zone to a place, and the owned ones to their own', () => {
    const { owner, off } = spread(groundsFor(FRONT_PLAN)); expect(owner.every((o) => o >= 0 && o < FRONT_PLAN.nodes.length)).toBe(true);
    for (const n of FRONT_PLAN.nodes) { const i = Math.round((n.z + 4400) / 32 - 0.5) * 275 + Math.round((n.x + 4400) / 32 - 0.5); expect(FRONT_PLAN.nodes[owner[i]!]!.id).toBe(groundOf(FRONT_PLAN, n.x, n.z)); expect(off[i]).toBe(0); }
  });
  it('knows on which side of the front ours are', () => {
    const ours = new Set<NodeId>(['shore.0', 'shore.1', 'shore.2', 'shore.9']), f = frontOf(frontRuns((id) => ({ phase: ours.has(id) ? 'front' : 'enemy' })), (n) => ours.has(FRONT_PLAN.nodes[n]!.id)); expect(f.runs.length).toBeGreaterThan(0);
    let right = 0, all = 0; for (const r of f.runs) for (let i = 4; i < r.points.length - 4; i += 7) { const [ax, az] = r.points[i - 1]!, [bx, bz] = r.points[i + 1]!, l = Math.hypot(bx - ax, bz - az) || 1, id = groundOf(FRONT_PLAN, r.points[i]![0] + ((bz - az) / l) * 60 * r.ours, r.points[i]![1] - ((bx - ax) / l) * 60 * r.ours); if (!id) continue; all++; if (ours.has(id)) right++; } expect(right / all).toBeGreaterThan(0.85);
  });
  it('has the ground before their line on the right side on the first day, when all but the portal is theirs', () => {
    const of: Phases = (id) => ({ phase: id === 'shore.0' ? 'front' : 'enemy' }), before = outside(FRONT_PLAN, of), f = frontOf(frontRuns(of), (n) => before(FRONT_PLAN.nodes[n]!.id)); expect(f.runs.length).toBeGreaterThan(0);
    let right = 0, all = 0; for (const r of f.runs) for (let i = 4; i < r.points.length - 4; i += 7) { const [ax, az] = r.points[i - 1]!, [bx, bz] = r.points[i + 1]!, l = Math.hypot(bx - ax, bz - az) || 1, id = groundOf(FRONT_PLAN, r.points[i]![0] + ((bz - az) / l) * 60 * r.ours, r.points[i]![1] - ((bx - ax) / l) * 60 * r.ours); if (!id) continue; all++; if (before(id)) right++; } expect(right / all).toBeGreaterThan(0.85);
  });
  it('keeps the ends of a line where they are when it is smoothed', () => { const run = Array.from({ length: 20 }, (_, i) => [i * 10, i % 2 ? 6 : 0] as const), s = smooth(run); expect(s[0]).toEqual(run[0]); expect(s.at(-1)).toEqual(run.at(-1)); expect(Math.max(...s.slice(5, 15).map((p) => Math.abs(p[1] - 3)))).toBeLessThan(1); });
});

describe('the ground under the round map', () => {
  const paint = (x: number, z: number): Uint8ClampedArray => { const it_ = roundSteps(land, { x0: x - 60, z0: z - 60, step: 1, n: 120, whole: false }); for (;;) { const r = it_.next(); if (r.done) return r.value.rgba; } };
  const mean = (c: Uint8ClampedArray, a: number): number => { let s = 0; for (let i = a; i < c.length; i += 4) s += c[i]!; return s / (c.length / 4); };
  it('has water blue, woods darker than fields, and roads on it', () => {
    const sea = paint(-1500, 900), field = paint(700, -1500), wood = paint(-1600, -1750); expect(mean(sea, 2)).toBeGreaterThan(mean(sea, 0) + 20); expect(mean(field, 0) + mean(field, 1)).toBeGreaterThan(mean(wood, 0) + mean(wood, 1) + 30);
    const [x, z] = FRONT_PLAN.ways[1]!.points[120]!, road = paint(x, z), at = (60 * 120 + 60) * 4; expect(road[at]! + road[at + 1]!).toBeGreaterThan(330);
  });
});
