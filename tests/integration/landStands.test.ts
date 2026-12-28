import { beforeAll, describe, expect, it } from 'vitest';
import { BASE, BOOKS, FOOTPRINTS, SHOWS_M, STANDS, contHeight, levelSeat, trianglesOf, type Drawn, type Stands, type StructureKind } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';
import { landDrawn, type OnLand } from '../../packages/client/src/render/env/continent/sense.ts';
import { valeDrawn } from '../../packages/client/src/render/env/vale/sense.ts';
import { DEEP_M, feetOf, hasBase, type Foot } from '../../packages/client/src/render/env/kit/base.ts';
import { KIT, type KitId } from '../../packages/client/src/render/env/kit/structures.ts';

/** Nothing that stands is skewed because the ground is: it is level on a base, or it lies there as one piece (shared/sense/stand.ts). */
const kinds = Object.keys(FOOTPRINTS) as StructureKind[], how = (kind: string): Stands | undefined => STANDS[kind as StructureKind];
/** In no plan and in no table: a lantern on a crook, which only the picture knows of. */
const OURS: ReadonlySet<string> = new Set(['crook_light']);
const feet = new Map<string, Foot[]>(), feetFor = (id: KitId, v: number): Foot[] => { const key = `${id}:${v}`; let f = feet.get(key); if (!f) feet.set(key, f = feetOf(KIT[id].build(v, 0)).filter((q) => q.y > -DEEP_M * 0.9)); return f; };
/** Does the model itself go down there, whatever box it comes out of? */
const deep = new Map<string, boolean>(), reaches = (id: KitId, v: number): boolean => { const key = `${id}:${v}`; let r = deep.get(key); if (r === undefined) deep.set(key, r = KIT[id].build(v, 0).some((q) => { for (let i = 1; i < q.poly.p.length; i += 3) if (q.poly.p[i]! < 0.05 - DEEP_M) return true; return false; })); return r; };
let land: OnLand[] = []; beforeAll(() => { installRealLand(); surveyRealm(); land = BOOKS.flatMap((b) => landDrawn(b.id, true)); }, 600_000);
const at = (d: { kind: string; x: number; z: number }): string => `${d.kind} at ${d.x.toFixed(0)}, ${d.z.toFixed(0)}`;

describe('how things stand', () => {
  it('has been said of every kind there is', () => {
    expect(kinds.filter((k) => !how(k))).toEqual([]); expect(Object.keys(STANDS).filter((k) => !(k in FOOTPRINTS))).toEqual([]);
    expect([...new Set(land.map((d) => d.b.kind as string))].filter((k) => !how(k) && !OURS.has(k))).toEqual([]);
  });
  it('is measured on the models as they are, in this world as in the other', () => {
    const wrong: string[] = [];
    for (const k of kinds) {
      if (!(k in KIT) || how(k) !== 'level') continue; const b = BASE[k] ?? [0, 0, 0, 0];
      for (let v = 0; v < KIT[k].variants; v++) for (const { ring } of feetFor(k, v)) for (const [x, z] of ring) if (x < b[0] - 0.05 || x > b[1] + 0.05 || z < b[2] - 0.05 || z > b[3] + 0.05) wrong.push(`${k} reaches to ${x.toFixed(2)}, ${z.toFixed(2)}: run scripts/sense/base.ts`);
    }
    expect([...new Set(wrong)].slice(0, 12)).toEqual([]);
  }, 120_000);
  it('skews nothing but what goes along with the ground', () => {
    const skewed = (d: Drawn, kind: string): boolean => !!(d.right || d.front) && !d.stiff && how(kind) !== 'along' && how(kind) !== 'grown';
    expect(land.length).toBeGreaterThan(100_000); expect(land.filter((d) => skewed(d, d.b.kind)).map(at).slice(0, 12)).toEqual([]);
    expect(valeDrawn().filter((d) => d.kind in STANDS && skewed(d, d.kind)).map(at).slice(0, 12)).toEqual([]);
  }, 300_000);
  it('gives whatever is level a base that reaches the ground, and no more of it to be seen than a step', () => {
    const wrong: string[] = []; let all = 0, high = 0;
    for (const d of land) {
      const { b } = d, w = BASE[b.kind], id = (b.look ?? b.kind) as KitId, look = b.seed % KIT[id].variants; if (!w || how(b.kind) !== 'level' || !hasBase(b.kind) || b.y !== undefined) continue;
      // She floats: what lies under her is the bed of the sea.
      if (b.kind === 'charlotte') continue;
      const kx = FOOTPRINTS[b.kind].k === 'gate' ? 1 : d.sx, c = Math.cos(d.yaw), n = Math.sin(d.yaw), wide = Math.max((w[1] - w[0]) * kx, (w[3] - w[2]) * d.sz) > 7; let shows = -9, hangs = -9; all++;
      const under = feetFor(id, look); if (under.length && !reaches(id, look)) wrong.push(`${at(d)}: ${id} has no base`);
      for (const f of under) for (const [x, z] of f.ring) { const u = x * kx, v = z * d.sz, g = contHeight(d.x + u * c + v * n, d.z - u * n + v * c); shows = Math.max(shows, d.y + Math.max(0, f.y) - g); hangs = Math.max(hangs, d.y - DEEP_M - g); }
      if (hangs > 0) wrong.push(`${at(d)}: under its base there are ${hangs.toFixed(2)} m of air`); if (!wide && shows > SHOWS_M + 0.12) high++;
      if (!wide && shows > SHOWS_M + 0.45) wrong.push(`${at(d)}: ${shows.toFixed(2)} m of base to be seen`);
    }
    expect(wrong.slice(0, 12), `${wrong.length} of ${all}`).toEqual([]); expect(high / all).toBeLessThan(0.01);
  }, 300_000);
  it('leaves nothing that lies on the ground in the air', () => {
    const wrong: string[] = []; let all = 0;
    for (const d of land) { if (how(d.b.kind) !== 'lies') continue; all++; if (Math.hypot(d.right ?? 0, d.front ?? 0) < 0.22) continue; const t = trianglesOf(d); let least = Infinity; for (let i = 0; i < t.length; i += 3) least = Math.min(least, t[i + 1]! - contHeight(t[i]!, t[i + 2]!)); if (least > 0.18) wrong.push(`${at(d)}: ${least.toFixed(2)} m over the ground`); }
    expect(all).toBeGreaterThan(20_000); expect(wrong.slice(0, 12), `${wrong.length} of ${all}`).toEqual([]);
  }, 300_000);
  it('keeps the floor where it was on level ground, and in the hill on a slope', () => {
    const well = { kind: 'well' as const, x: 0, z: 0, yaw: 0.4, s: 1 };
    expect(levelSeat(well, () => 5).y).toBeCloseTo(5.01, 5); const hill = levelSeat(well, (x) => x * 0.5); expect(hill.foot).toBeLessThan(SHOWS_M + 0.02); expect(hill.fall).toBeGreaterThan(0.9);
  });
});
