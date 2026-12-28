import { describe, expect, it } from 'vitest';
import { LIMBS, WONDER_KINDS, WONDER_NAMES, type Footprint, type WonderKind, type WonderStructureKind } from '@frontier/shared';
import type { Prop } from '../src/render/env/kit/prop.ts';
import { WONDER_KIT, WONDER_PACKS, inWonders } from '../src/render/env/kit/wonders/index.ts';

/** The large things in the middles of places: that every look of every one of them can be drawn, at what cost, and that one runs into what one sees. */
const NAMES = WONDER_NAMES.filter((k) => !(WONDER_KINDS[k] as WonderKind).blank), row = (k: WonderStructureKind): WonderKind => WONDER_KINDS[k];
/** What the dearest thing of the first three countries has close by, and what one costs from afar. */
const NEAR = 11_500, FAR = 1_800;
/** One stands under these, or before them in the open, and sees why one cannot go on: a bowl on legs, a wave that hangs over, nets and lines overhead, a hull on stocks. */
const OVERHANGS: ReadonlySet<string> = new Set(['great_bowl', 'glass_wave', 'lamp_dredger', 'cold_forge', 'charlotte', 'cloud_net', 'whirl_dryer', 'river_sieve', 'maypole', 'weather_rail', 'unlit_tree', 'black_marquee', 'vat_hoist', 'giant_shelves', 'cast_mould', 'rain_funnel', 'milked_cloud', 'burnt_yurt', 'tiptoe_tree', 'forty_ropes', 'moved_house', 'barge_scale']);

const tris = (p: Prop): number => p.reduce((n, q) => n + q.poly.f.length / 3, 0);
const C = 0.4, G = 60, N = 2 * G + 1;
/** Cells of its ground plan that are full between knee and head, and those of them that are more than a pole or a bucket: 1.2 metres each way. */
function plan(prop: Prop): { full: [number, number][]; mass: [number, number][] } {
  const seen = new Uint8Array(N * N), open = new Uint8Array(N * N), full = (x: number, z: number): boolean => !open[x * N + z];
  for (const { poly: { p, f } } of prop) for (let i = 0; i < f.length; i += 3) {
    const v = (q: number, o: number): number => p[f[i + q]! * 3 + o]!, y0 = Math.min(v(0, 1), v(1, 1), v(2, 1)), y1 = Math.max(v(0, 1), v(1, 1), v(2, 1)); if (y1 < 0.5 || y0 > 1.9) continue;
    const long = (q: number): number => Math.hypot(v(q, 0) - v(0, 0), v(q, 1) - v(0, 1), v(q, 2) - v(0, 2)), n = Math.min(90, Math.max(1, Math.ceil(Math.max(long(1), long(2)) / 0.25)));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const at = (o: number): number => v(0, o) + ((v(1, o) - v(0, o)) * a + (v(2, o) - v(0, o)) * b) / n, y = at(1); if (y > 0.5 && y < 1.9) seen[(Math.round(at(0) / C) + G) * N + Math.round(at(2) / C) + G] = 1; }
  }
  const next = [0]; open[0] = 1;
  while (next.length) { const c = next.pop()!, x = Math.floor(c / N), z = c % N; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const X = x + u, Z = z + w; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const d = X * N + Z; if (!open[d] && !seen[d]) { open[d] = 1; next.push(d); } } }
  const out = { full: [] as [number, number][], mass: [] as [number, number][] }, thick = new Uint8Array(N * N), AROUND = [-1, 0, 1].flatMap((u) => [-1, 0, 1].map((w) => [u, w] as const));
  for (let x = 1; x < N - 1; x++) for (let z = 1; z < N - 1; z++) if (AROUND.every(([u, w]) => full(x + u, z + w))) for (const [u, w] of AROUND) thick[(x + u) * N + z + w] = 1;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) { const at: [number, number] = [(x - G) * C, (z - G) * C]; if (full(x, z)) out.full.push(at); if (thick[x * N + z]) out.mass.push(at); }
  return out;
}
const beyond = (f: Footprint, x: number, z: number): number => f.k === 'none' ? Infinity : f.k === 'circle' ? Math.hypot(x, z) - f.r : f.k === 'gate' ? Math.max(Math.abs(x) - f.hx, f.open - Math.abs(x), Math.abs(z) - f.hz, 0) : Math.hypot(Math.max(0, Math.abs(x) - f.hx), Math.max(0, Math.abs(z) - f.hz));
const rim = (f: Footprint): [number, number][] => f.k === 'circle' ? Array.from({ length: 24 }, (_, a) => [Math.sin((a / 12) * Math.PI) * f.r, Math.cos((a / 12) * Math.PI) * f.r]) : f.k === 'box' ? Array.from({ length: 13 }, (_, a) => a / 6 - 1).flatMap((q) => [-1, 1].flatMap((s): [number, number][] => [[q * f.hx, s * f.hz], [s * f.hx, q * f.hz]])) : [];

describe('the large things in the middles of places', () => {
  it('come in so many looks as their row says, a whole number, and each of them can be drawn', () => {
    for (const k of NAMES) {
      const { looks = 1 } = row(k); expect(Number.isInteger(looks) && looks > 0, `${k}: ${looks} looks`).toBe(true);
      for (let seed = 0; seed < looks + 2; seed++) { const { look, seed: at } = inWonders(k, seed), pack = WONDER_PACKS[look]!; expect(Number.isInteger(at) && at >= 0 && at < pack.variants, `${k} by seed ${seed}`).toBe(true); expect(() => pack.plume?.(at), k).not.toThrow(); }
    }
  });
  it('have no broken corner, and cost no more than their like in the older countries', () => {
    for (const k of NAMES) for (let v = 0; v < (row(k).looks ?? 1); v++) {
      const near = WONDER_KIT[k].build(v, 0), far = WONDER_KIT[k].build(v, 1);
      for (const [name, prop] of [['near', near], ['far', far]] as const) for (const { poly: { p, f } } of prop) { expect(p.every(Number.isFinite), `${k} ${name}`).toBe(true); expect(f.every((i) => i >= 0 && i * 3 < p.length), `${k} ${name}`).toBe(true); }
      if (!row(k).small) expect(tris(far), `${k} from afar`).toBeLessThan(FAR); expect(tris(near), `${k} close by`).toBeLessThan(NEAR);
    }
  }, 240_000);
  it('have no side without a normal: what is drawn from both sides would come out black', () => {
    for (const k of NAMES) for (const d of [0, 1] as const) WONDER_KIT[k].build(0, d).forEach(({ poly: { p, f, g, h = g } }, i) => {
      const sum = new Map<number, [number, number, number, number]>(); let gone = 0, all = 0;
      for (let t = 0; t < f.length / 3; t++) {
        const v = (q: number, o: number): number => p[f[t * 3 + q]! * 3 + o]! - p[f[t * 3]! * 3 + o]!, x = v(1, 1) * v(2, 2) - v(1, 2) * v(2, 1), y = v(1, 2) * v(2, 0) - v(1, 0) * v(2, 2), z = v(1, 0) * v(2, 1) - v(1, 1) * v(2, 0), s = sum.get(h[t]!) ?? [0, 0, 0, 0];
        s[0] += x; s[1] += y; s[2] += z; s[3] += Math.hypot(x, y, z); sum.set(h[t]!, s);
      }
      for (const [x, y, z, l] of sum.values()) { all += l; if (Math.hypot(x, y, z) < 0.3 * l) gone += l; }
      expect(gone / Math.max(all, 1), `${k}, part ${i}, ${d ? 'from afar' : 'close by'}`).toBeLessThan(0.02);
    });
  }, 240_000);
  it('one runs into what one sees, and into nothing else', () => {
    for (const k of NAMES) {
      const { foot } = row(k), limbs = LIMBS[k] ?? []; if (foot.k === 'none' || OVERHANGS.has(k)) continue;
      const { full, mass } = plan(WONDER_KIT[k].build(0, 0)), out = mass.map(([x, z]) => Math.min(beyond(foot, x, z), ...limbs.map(([a, b, r]) => Math.hypot(x - a, z - b) - r))).sort((a, b) => b - a);
      expect.soft(out[Math.floor(out.length * 0.03)] ?? 0, `${k}: metres of it that one walks through`).toBeLessThan(1.3);
      const air = rim(foot).map(([x, z]) => Math.min(99, ...full.map((o) => Math.hypot(o[0] - x, o[1] - z)))).sort((a, b) => b - a);
      expect.soft(air[Math.floor(air.length * 0.12)] ?? 0, `${k}: metres of wall that nobody sees`).toBeLessThan(2);
      for (const [a, b, r] of limbs) if (foot.k === 'gate') expect.soft(Math.abs(a) - r, `${k}: the limb at ${a}/${b} stands in the way through`).toBeGreaterThan(1.4);
    }
  }, 240_000);
});
