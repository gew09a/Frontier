import { CELL_M, REGION_IDS, cellScatter, contSlope, installLand, rimAt, type RegionId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { checkLand } from '../../shared/test/checkLand.ts';
import { readLand } from '../src/world/land.ts';
import { SIDE, STEP, cellOf, pits, walkFrom, type Walk } from './landWalk.ts';

const land = readLand();
const of = (kind: string, region?: RegionId) => land.sites.filter((s) => s.kind === kind && (!region || s.region === region));
let walked: Walk | null = null;
const walk = (): Walk => { const g = of('gate')[0]!; return (walked ??= walkFrom(land, g.x, g.z)); };

describe('the real Aldermark', () => {
  it('keeps what every land has to keep', () => { checkLand(land, 211); });

  it('is the same land every time', () => {
    const again = readLand();
    for (let i = 0; i < 400; i++) { const x = -4900 + (i * 7919) % 9800, z = -4900 + (i * 5381) % 9800; expect(again.height(x + 0.37, z + 0.11)).toBe(land.height(x + 0.37, z + 0.11)); }
    expect(again.scatter(-39, 24)).toEqual(land.scatter(-39, 24));
  });

  it('has rivers that only ever run downhill, and end in water or in the salt', () => {
    for (const r of land.rivers) {
      for (let i = 1; i < r.points.length; i++) expect(r.points[i]!.level, `${r.name} at ${i}`).toBeLessThanOrEqual(r.points[i - 1]!.level + 0.03);
      const e = r.points.at(-1)!, others = land.rivers.some((o) => o !== r && o.points.some((p) => Math.hypot(p.x - e.x, p.z - e.z) < p.half + 14)), w = land.water(e.x, e.z), pan = Math.hypot(e.x - 3560, e.z - 3340) < 700;
      // Lava may die under its own crust instead: there the ground closes over it.
      expect(others || w !== null || pan || r.mouth === 'crust', `${r.name || 'a brook'} ends at ${e.x.toFixed(0)}, ${e.z.toFixed(0)}`).toBe(true);
    }
  });

  it('says of every line how it begins, how it ends and how wide its bed is, also where the file does not', () => {
    for (const r of land.rivers) {
      expect(r.head, r.name).toBeTruthy(); expect(r.mouth, r.name).toBeTruthy();
      for (const p of r.points) { expect(Math.min(p.bedL, p.bedR)).toBeGreaterThanOrEqual(p.half - 0.1); expect(p.deep).toBeGreaterThan(0); expect(p.bank).toBeGreaterThanOrEqual(0); expect(p.crust).toBeGreaterThanOrEqual(0); expect(p.crust).toBeLessThanOrEqual(r.kind === 'lava' ? 1 : 0); }
    }
  });

  /** Countries whose ground has been made anew (STAGES in scripts/worldgen/sculpt.py). */
  const ANEW = new Set<RegionId>(['cinderlands', 'wyrmspine', 'stormcrown', 'riven', 'skerrow', 'highmarch', 'hollowdown', 'sallowfen', 'elderwood', 'dawnreach', 'amberveldt', 'jadewater', 'sunscar', 'frostmere', 'gloamwood', 'palewaste']);
  it('lays every line once, and on the ground', () => {
    // At a fall one point stands on the edge and the next at the foot: there the lower of the two counts.
    const hangs: string[] = [], before = new Set<string>();
    for (const [k, r] of land.rivers.entries()) r.points.forEach((p, i) => {
      const over = (r.points[i + 1] ?? p).level - p.deep - land.height(p.x, p.z); if (over <= 1.5) return;
      // Fourteen brooks in countries that have not been made anew yet do this at a point or two; no more may join them.
      const c = land.region(p.x, p.z); if (c && ANEW.has(c)) hangs.push(`${r.name || r.kind} ${k} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}: ${over.toFixed(1)} m`); else before.add(`${k}`);
    });
    expect(hangs).toEqual([]); expect(before.size).toBeLessThanOrEqual(14);
    // Forks and mouths touch at a point; nobody runs along in another's bed.
    const at = new Map<string, { k: number; x: number; z: number }[]>(), key = (x: number, z: number): string => `${Math.floor(x / 4)},${Math.floor(z / 4)}`, shared = new Map<string, number>();
    for (const [k, r] of land.rivers.entries()) for (const p of r.points) {
      const met = new Set<number>(), cx = Math.floor(p.x / 4), cz = Math.floor(p.z / 4);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const q of at.get(`${cx + dx},${cz + dz}`) ?? []) if (q.k !== k && Math.hypot(q.x - p.x, q.z - p.z) < 2) met.add(q.k);
      for (const o of met) shared.set(`${o} and ${k}`, (shared.get(`${o} and ${k}`) ?? 0) + 1);
      const c = key(p.x, p.z), l = at.get(c); if (l) l.push({ k, x: p.x, z: p.z }); else at.set(c, [{ k, x: p.x, z: p.z }]);
    }
    expect([...shared].filter(([, n]) => n > 3)).toEqual([]);
  });

  it('holds its water: no lake or river stands above the land beside it', () => {
    let hanging = 0, asked = 0;
    for (const r of land.rivers) for (let i = 2; i + 2 < r.points.length; i += 3) {
      const a = r.points[i]!, b = r.points[i + 1]!, m = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / m, nz = (b.x - a.x) / m;
      for (const s of [-1, 1]) { const x = a.x + nx * s * (a.half + 5), z = a.z + nz * s * (a.half + 5); asked++; if (land.height(x, z) < a.level - 0.4 && !land.water(x, z)) hanging++; }
    }
    expect(hanging / asked).toBeLessThan(0.01);
    // Standing water: from a wet point to a dry neighbour the ground has to come up through the surface. Pairs of points in one bulk question.
    const n = 170, height = new Float32Array(4), waterLevel = new Float32Array(4), waterKind = new Uint8Array(4);
    for (let i = 0; i < n * n; i++) {
      const x = -5000 + (i % n) * 59, z = -5000 + Math.floor(i / n) * 59; land.sampleGrid!(x, z, 6, 2, { height, waterLevel, waterKind });
      if (waterKind[0] && waterKind[0] !== 3 && waterKind[0] !== 5) for (let k = 1; k < 4; k++) if (!waterKind[k] && height[k]! < waterLevel[0]! - 0.35) throw new Error(`still water at ${x}, ${z} ends in a wall of water`);
    }
  });

  it('leads no road through deep water where there is no bridge', () => {
    // Two metres by two along the middle of every road: a cart gets through 0.35 m. Countries whose roads are still the old ones are not asked.
    const bridges = of('bridge'), wet = new Set<string>(), known = new Set<string>([]);
    for (const r of land.roads) for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i]!, b = r.points[i + 1]!, m = Math.hypot(b.x - a.x, b.z - a.z), c = land.region(a.x, a.z); if (!c || !ANEW.has(c) || known.has(c)) continue;
      for (let t = 0; t < m; t += 2) { const x = a.x + (b.x - a.x) * t / m, z = a.z + (b.z - a.z) * t / m, w = land.water(x, z); if (w && w.depth > 0.35 && !bridges.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 4)) wet.add(`${c} at ${x.toFixed(0)}, ${z.toFixed(0)}: ${w.depth.toFixed(2)} m`); }
    }
    expect([...wet]).toEqual([]);
  });

  it('has roads one can walk from end to end', () => {
    for (const r of land.roads) for (let i = 0; i + 1 < r.points.length; i++) {
      const a = r.points[i]!, b = r.points[i + 1]!, m = Math.hypot(b.x - a.x, b.z - a.z); if (m < 1) continue;
      const grade = Math.abs(land.height(b.x, b.z) - land.height(a.x, a.z)) / m, w = land.water(a.x, a.z);
      expect(grade, `road at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`).toBeLessThan(0.62);
      expect(w ? w.depth : 0, `road under water at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`).toBeLessThan(0.8);
    }
  });

  it('can be reached on foot from the gate: every place, and most of the ground', () => {
    const w = walk(), cut: string[] = [];
    for (const s of land.sites) if (s.kind !== 'bridge') { let ok = false; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) ok ||= w.seen[cellOf(s.x + dx * STEP, s.z + dz * STEP)] === 1; if (!ok) cut.push(`${s.id} (${s.x}, ${s.z})`); }
    expect(cut).toEqual([]);
    const dry: Record<string, [number, number]> = {};
    for (let i = 0; i < SIDE * SIDE; i += 7) { if (w.deep[i]! > 0) continue; const r = land.region((i % SIDE) * STEP - 5120, Math.floor(i / SIDE) * STEP - 5120); if (!r) continue; const d = (dry[r] ??= [0, 0]); d[0]++; if (w.seen[i]) d[1]++; }
    for (const r of REGION_IDS) expect(dry[r]![1] / dry[r]![0], `share of ${r} one can reach`).toBeGreaterThan(0.6);
  });

  it('has no pit one falls into and never leaves, but where a dungeon lies in it', () => { installLand(land); const g = of('gate')[0]!; expect(pits(walkFrom(land, g.x, g.z, true)).filter((p) => !rimAt(p.x, p.z))).toEqual([]); });

  it('lets no desert lie beside ice, and no jungle beside dunes', () => {
    const n = 256, step = 40, x0 = -5100, height = new Float32Array(n * n), biomeIds = new Uint8Array(3 * n * n), biomeWeights = new Float32Array(3 * n * n), names = land.biomeNames!;
    land.sampleGrid!(x0, x0, step, n, { height, biomeIds, biomeWeights });
    const at = (i: number) => names[biomeIds[3 * i]!]!, far = (a: string[], b: string[], metres: number): string[] => {
      const k = Math.ceil(metres / step), out: string[] = [];
      for (let i = 0; i < n * n; i++) { if (!a.includes(at(i)) || height[i]! < 0) continue; const c = i % n, r = (i - c) / n;
        for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) { const C = c + dx, R = r + dz; if (C < 0 || R < 0 || C >= n || R >= n || Math.hypot(dx, dz) * step > metres) continue; const j = R * n + C; if (height[j]! > 0 && b.includes(at(j))) out.push(`${at(i)} at ${x0 + c * step}, ${x0 + r * step} beside ${at(j)}`); } }
      return out;
    };
    expect(far(['dunes', 'mesa', 'saltflat', 'jungle', 'mangrove', 'savanna'], ['glacier', 'snowpeak', 'taiga'], 400).slice(0, 5)).toEqual([]);
    expect(far(['dunes', 'saltflat'], ['jungle', 'oldgrowth', 'broadleaf'], 300).slice(0, 5)).toEqual([]);
    expect(far(['oldgrowth', 'meadow'], ['glacier', 'dunes'], 300).slice(0, 5)).toEqual([]);
  });

  it('has more than one kind of country in every region', () => {
    const seen: Record<string, Record<string, number>> = {};
    for (let x = -5000; x < 5000; x += 73) for (let z = -5000; z < 5000; z += 73) { const r = land.region(x, z); if (!r) continue; const b = land.biome(x, z), m = (seen[r] ??= {}); m[b] = (m[b] ?? 0) + 1; }
    for (const r of REGION_IDS) { const m = Object.values(seen[r]!), sum = m.reduce((a, b) => a + b, 0); expect(m.filter((c) => c / sum > 0.03).length, `${r}: ${JSON.stringify(seen[r])}`).toBeGreaterThanOrEqual(3); }
  });

  it('gives content what it asked for', () => {
    for (const r of REGION_IDS) {
      expect(of('town', r).length + of('capital', r).length, r).toBeGreaterThanOrEqual(1); expect(of('village', r).length, r).toBeGreaterThanOrEqual(2);
      for (const [k, n] of [['camp', 3], ['ruin', 3], ['landmark', 3], ['dungeon', 1], ['waystone', 2], ['founding', 1]] as const) expect(of(k, r).length, `${k} in ${r}`).toBeGreaterThanOrEqual(n);
    }
    for (const id of ['briarvale_gate', 'hollowdown_town', 'drowned_abbey', 'dawnhold']) expect(land.sites.some((s) => s.id === id), id).toBe(true);
    expect(of('founding').length).toBeGreaterThanOrEqual(34);
  });

  it('grows nothing where a dungeon lies under the open sky', () => {
    installLand(land);
    for (const s of land.sites) for (const rim of s.rim ?? []) { const x = rim.map((p) => p[0]), z = rim.map((p) => p[1]);
      for (let cx = Math.floor(Math.min(...x) / CELL_M); cx <= Math.max(...x) / CELL_M; cx++) for (let cz = Math.floor(Math.min(...z) / CELL_M); cz <= Math.max(...z) / CELL_M; cz++) expect(cellScatter(cx, cz).filter((t) => rimAt(t.x, t.z))).toEqual([]);
    }
  });

  it('builds on level ground', () => {
    installLand(land);
    for (const s of land.sites) {
      if (s.kind === 'bridge' || s.kind === 'waystone' || s.kind === 'landmark') continue;
      let steep = 0, n = 0;
      // The door to a dungeon under the sky stands in a wall: the ground before it counts.
      for (let a = 0; a < 6.2; a += 0.52) for (const k of [0.25, 0.55, 0.8]) { if (s.rim && Math.cos(a - s.yaw) < 0.75) continue; steep += contSlope(s.x + Math.sin(a) * s.r * k, s.z + Math.cos(a) * s.r * k, 4); n++; }
      expect(steep / n, `${s.id} (${s.x}, ${s.z})`).toBeLessThan(s.kind === 'harbour' ? 0.32 : 0.2);
    }
  });

  it('answers fast enough for feet', () => {
    let x = -2500, z = 1500, sum = 0; for (let i = 0; i < 2e5; i++) { x += 0.05 * ((i & 7) - 3.5); z += 0.05 * ((i & 15) - 7.5); sum += land.height(x, z); }
    const t = performance.now(); for (let i = 0; i < 1e6; i++) { x += 0.05 * ((i & 7) - 3.5); z += 0.05 * ((i & 15) - 7.5); sum += land.height(x, z); }
    expect(Number.isFinite(sum)).toBe(true); expect((performance.now() - t) / 1e3).toBeLessThan(1);
  });
});
