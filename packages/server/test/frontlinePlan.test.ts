import { describe, expect, it } from 'vitest';
import { installLand, regionAt } from '@frontier/shared';
import { FRONT_NODES, FRONT_PLAN, FRONT_WAYS, FRONT_WILDS, frontCell } from '@frontier/shared/frontline';
import { landOf, nodeId, numberOf, type Spot } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';
import { onFoot } from './frontFeet.ts';

const land = readLand(new URL('../../shared/assets/frontline/', import.meta.url));
type Pt = readonly [number, number];
const corners = (s: Spot, w: number, d: number): Pt[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [s.x + Math.cos(s.yaw) * a! * w / 2 + Math.sin(s.yaw) * b! * d / 2, s.z - Math.sin(s.yaw) * a! * w / 2 + Math.cos(s.yaw) * b! * d / 2] as const);
/** Two boxes run into each other unless some side of one of them keeps the other out. */
const meet = (a: Pt[], b: Pt[]): boolean => ![a, b].some((q) => q.some((p, i) => { const n = q[(i + 1) % 4]!, ax = n[1] - p[1], az = p[0] - n[0], on = (r: Pt[]): number[] => r.map((c) => c[0] * ax + c[1] * az), u = on(a), v = on(b); return Math.max(...u) <= Math.min(...v) || Math.max(...v) <= Math.min(...u); }));
/** Metres between the highest and the lowest ground under a box. */
const uneven = (s: Spot, w: number, d: number): number => { const h: number[] = []; for (let a = -1; a <= 1; a += 0.25) for (let b = -1; b <= 1; b += 0.25) h.push(land.height(s.x + Math.cos(s.yaw) * a * w / 2 + Math.sin(s.yaw) * b * d / 2, s.z - Math.sin(s.yaw) * a * w / 2 + Math.cos(s.yaw) * b * d / 2)); return Math.max(...h) - Math.min(...h); };

const feet = onFoot(land), reached = feet.reached;

describe('the first land', () => {
  it('has its nodes in their order, land after land, and none hangs on one road alone', () => {
    for (const l of FRONT_PLAN.lands) expect(l.nodes.map((n) => n.id)).toEqual(l.nodes.map((_, i) => nodeId(l.id, i)));
    for (const n of FRONT_NODES) expect(nodeId(landOf(n.id), numberOf(n.id))).toBe(n.id);
    for (const n of FRONT_NODES) expect(FRONT_WAYS.filter((w) => w.a === n.id || w.b === n.id).length, n.id).toBeGreaterThanOrEqual(2);
  });
  it('has ways of 700 to 2200 m, and never one that is steep, under water or broken off, bridges among them', () => {
    const bad: string[] = [];
    for (const w of FRONT_WAYS) {
      const a = FRONT_NODES.find((n) => n.id === w.a)!, b = FRONT_NODES.find((n) => n.id === w.b)!, p = w.points; let long = 0, steepest = 0;
      for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]); long += d; steepest = Math.max(steepest, Math.abs(land.height(...p[i]!) - land.height(...p[i - 1]!)) / d); if (d > 9) bad.push(`${w.a}-${w.b} jumps ${d.toFixed(0)} m at ${p[i]!.join(' ')}`); }
      if (long < 700 || long > 2200) bad.push(`${w.a}-${w.b} is ${Math.round(long)} m long`);
      // Half a metre at a time: a gap in a bridge is no wider than a stride, and nobody gets over it.
      for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1]!, [bx, bz] = p[i]!, d = Math.hypot(bx - ax, bz - az); let was = land.height(ax, az); for (let k = 0.5; k < d; k += 0.5) { const x = ax + ((bx - ax) * k) / d, z = az + ((bz - az) * k) / d, h = land.height(x, z); if (Math.abs(h - was) > 0.42) { bad.push(`${w.a}-${w.b}: a step of ${Math.abs(h - was).toFixed(1)} m at ${x.toFixed(0)} ${z.toFixed(0)}`); break; } was = h; } }
      if (steepest > 0.36) bad.push(`${w.a}-${w.b} climbs ${steepest.toFixed(2)}`);
      if (Math.hypot(p[0]![0] - a.x, p[0]![1] - a.z) > 8 || Math.hypot(p.at(-1)![0] - b.x, p.at(-1)![1] - b.z) > 8) bad.push(`${w.a}-${w.b} ends somewhere else`);
      const off = p.filter((q) => !reached(...q)); if (off.length) bad.push(`${w.a}-${w.b}: nobody gets to ${off[0]!.join(' ')}`);
      const wet = p.filter((q) => (land.water(...q)?.depth ?? 0) > 0.5); if (wet.length) bad.push(`${w.a}-${w.b} is under water at ${wet[0]!.join(' ')}`);
    }
    expect(bad).toEqual([]);
  });
  it('builds on level ground, and nothing in anything else or in the road', () => {
    const bad: string[] = [];
    for (const n of FRONT_NODES) {
      const boxes = [{ what: 'yard', s: n.yard, w: 24, d: 16 }, { what: 'banner', s: n.banner, w: 16, d: 16 }, { what: 'captain', s: n.captain, w: 15, d: 15 }, ...n.plots.map((p) => ({ what: p.kind as string, s: p, w: p.w, d: p.d }))];
      for (const [i, b] of boxes.entries()) {
        const c = corners(b.s, b.w, b.d), u = uneven(b.s, b.w, b.d);
        if (u > 1.6) bad.push(`${n.id} ${b.what}: ${u.toFixed(1)} m uneven`);
        if ([...c, [b.s.x, b.s.z] as const].some(([x, z]) => land.road(x, z) < 0)) bad.push(`${n.id} ${b.what} in the road`);
        if (!reached(b.s.x, b.s.z)) bad.push(`${n.id} ${b.what}: nobody gets there`);
        for (const o of boxes.slice(i + 1)) if (meet(c, corners(o.s, o.w, o.d))) bad.push(`${n.id} ${b.what} in ${o.what}`);
      }
      if (n.plots.length !== 5) bad.push(`${n.id} has ${n.plots.length} plots`);
      if (n.ring > 0 && (n.camps.length < 2 || n.camps.length > 3)) bad.push(`${n.id} has ${n.camps.length} camps`);
      for (const [i, c] of n.camps.entries()) { const u = uneven(c, 22, 22); if (u > 3) bad.push(`${n.id} camp ${i}: ${u.toFixed(1)} m uneven`); if (!reached(c.x, c.z)) bad.push(`${n.id} camp ${i}: nobody gets there`); if (land.road(c.x, c.z) < 8) bad.push(`${n.id} camp ${i} in the road`); }
    }
    for (const w of FRONT_WILDS) if (!reached(w.x, w.z)) bad.push(`${w.id}: nobody gets there`);
    expect(bad).toEqual([]);
  });
  it('keeps what stands for good off the roads, and there is something by every road', () => {
    installLand(land); const all = [], bad: string[] = []; for (let x = -44; x < 44; x++) for (let z = -52; z < 38; z++) all.push(...frontCell(x, z).structures);
    // The gate of a road out of the land stands across its road: it is shut until the land behind it opens.
    for (const q of all) if (q.kind !== 'old_shut_gate' && land.road(q.x, q.z) < 1.5 || (land.water(q.x, q.z)?.depth ?? 0) > 0.1) bad.push(`${q.kind} at ${q.x.toFixed(0)} ${q.z.toFixed(0)}`);
    expect(bad).toEqual([]);
    for (const w of FRONT_WAYS) { const p = w.points.slice(Math.floor(w.points.length * 0.25), Math.ceil(w.points.length * 0.78)); expect(all.some((q) => p.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 48)), `${w.a}-${w.b}`).toBe(true); }
  });
  it('lets nobody out over the mountains, on whichever side', () => {
    // But for the pass into the next land, which is a road like any other.
    const pass = FRONT_WAYS.filter((w) => landOf(w.a) !== landOf(w.b)).flatMap((w) => w.points), inPass = (x: number, z: number): boolean => pass.some((q) => Math.hypot(q[0] - x, q[1] - z) < 130);
    installLand(land); const out: string[] = [];
    // What belongs to no country lies behind the border: a step or two over it is the border itself, and sand in the mouth of a river, hardly above the sea, leads nowhere.
    for (const { x, z } of feet.all()) { if (regionAt(x, z) !== null || land.height(x, z) < 1.5 || land.water(x, z) || inPass(x, z)) continue; let near = false; for (let a = 0; a < 8 && !near; a++) near = regionAt(x + Math.sin(a * 0.785) * 40, z + Math.cos(a * 0.785) * 40) !== null; if (!near) out.push(`${x}, ${z}`); }
    expect(out.slice(0, 5)).toEqual([]);
  });
});
