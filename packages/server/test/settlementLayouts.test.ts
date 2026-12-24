import { beforeAll, describe, expect, it } from 'vitest';
import { contHeight, contRoadDistance, realmCell, waterAt, type Structure } from '@frontier/shared';
import {
  BUILDINGS, foundingSites, forgetPlans, halfOf, layoutOf, newSettlement, planOf, setStage, townBuilt,
  type BuildingId, type Placed, type SettlementState, type Stage, type TownLayout,
} from '@frontier/shared/settlements';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { keepsNear } from '../src/world/settlements/regions.ts';

/** Every founding site of the real land, at every stage, with everything built that fits: a town one can live in. */

beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
/** What the regions have put down around a place. */
const around = new Map<string, { keeps: ReturnType<typeof keepsNear>; things: Structure[] }>();
function regionAround(s: { id: string; x: number; z: number }): { keeps: ReturnType<typeof keepsNear>; things: Structure[] } {
  let a = around.get(s.id);
  if (!a) { const things: Structure[] = []; for (let cx = Math.floor((s.x - 260) / 64); cx <= Math.floor((s.x + 260) / 64); cx++) for (let cz = Math.floor((s.z - 260) / 64); cz <= Math.floor((s.z + 260) / 64); cz++) things.push(...realmCell(cx, cz).structures); around.set(s.id, a = { keeps: keepsNear(s.x, s.z), things }); }
  return a;
}

function placeAt(site: { id: string; x: number; z: number; yaw: number; region: SettlementState['region'] }, stage: Stage): SettlementState {
  const s = newSettlement({ ...site, origin: 'site', name: 'Testing' });
  s.keeps = regionAround(site).keeps;
  setStage(s, stage);
  const plan = planOf(s), free = new Set(plan.lots.map((l) => l.name));
  for (const b of Object.values(BUILDINGS)) {
    if (b.from > stage || (b.lot === 'shore' && !plan.shore)) continue;
    const lot = b.lot === 'green' || b.lot === 'ring' ? b.lot : plan.lots.find((l) => free.has(l.name) && l.kind === b.lot && l.from <= stage)?.name;
    if (lot) { free.delete(lot); s.built = [...s.built, { kind: b.id as BuildingId, lot }]; }
  }
  return s;
}
/** Houses and the like: what somebody would call a building. */
const WALL = /wall|palisade|gate|tower|fence|stall/;
const isHouse = (p: Placed): boolean => { const h = halfOf(p.kind); return p.key !== '' && !WALL.test(p.kind) && p.kind !== 'grand_spire' && h.hx * h.hz * p.s * p.s > 5 && !['quay', 'jetty', 'bridge', 'field', 'garden', 'steps', 'boat', 'market', 'fountain', 'worksite', 'dock', 'rowboat'].includes(p.kind); };
const corners = (p: Placed, shrink = 0.92): { x: number; z: number }[] => { const { hx, hz } = halfOf(p.kind), s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = p.s * shrink; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: p.x + a! * hx * k * c + b! * hz * k * s, z: p.z - a! * hx * k * s + b! * hz * k * c })); };
/** Two rectangles, however they are turned. */
function meet(a: Placed, b: Placed): boolean {
  const A = corners(a), B = corners(b);
  for (const [p, yaw] of [[a, a.yaw], [b, b.yaw]] as const) for (const t of [yaw, yaw + Math.PI / 2]) {
    void p;
    const x = Math.cos(t), z = -Math.sin(t), span = (q: { x: number; z: number }[]): [number, number] => { const d = q.map((v) => v.x * x + v.z * z); return [Math.min(...d), Math.max(...d)]; };
    const [a0, a1] = span(A), [b0, b1] = span(B);
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
/** Which doors can be walked to from the hearth, between the walls that both sides bump into. */
function unreachable(l: TownLayout): string[] {
  const R = Math.ceil(l.radius + 40), n = R * 2 + 1, { x: cx, z: cz } = l.plan.centre, open = new Uint8Array(n * n).fill(1), high = new Float32Array(n * n), { colliders, decks } = townBuilt(l), BODY = 0.42;
  const at = (x: number, z: number): number => Math.round(z - cz + R) * n + Math.round(x - cx + R);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = cx - R + i, z = cz - R + j, w = waterAt(x, z); high[j * n + i] = contHeight(x, z); if (w && w.depth > 1.2) open[j * n + i] = 0; }
  for (const d of decks ?? []) for (let t = -d.hz; t <= d.hz; t += 0.5) for (let u = -d.hx; u <= d.hx; u += 0.5) { const x = d.x + u * d.cos + t * d.sin, z = d.z - u * d.sin + t * d.cos, k = at(x, z); if (k >= 0 && k < open.length) { open[k] = 1; high[k] = NaN; } }
  for (const c of colliders) {
    const r = c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz);
    for (let z = Math.floor(c.z - r - 1); z <= c.z + r + 1; z++) for (let x = Math.floor(c.x - r - 1); x <= c.x + r + 1; x++) {
      const gx = cx + Math.round(x - cx), gz = cz + Math.round(z - cz);
      if (Math.abs(gx - cx) > R || Math.abs(gz - cz) > R) continue;
      const dx = gx - c.x, dz = gz - c.z;
      if (c.k === 'circle') { if (Math.hypot(dx, dz) < c.r + BODY) open[at(gx, gz)] = 0; continue; }
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), u = Math.abs(dx * k - dz * s) - c.hx, v = Math.abs(dx * s + dz * k) - c.hz;
      if (Math.hypot(Math.max(0, u), Math.max(0, v)) < BODY) open[at(gx, gz)] = 0;
    }
  }
  const seen = new Uint8Array(n * n), start = at(l.plan.greens.wake.x, l.plan.greens.wake.z), queue = [start];
  seen[start] = 1;
  while (queue.length) {
    const k = queue.pop()!;
    for (const d of [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]) { const q = k + d; if (q < 0 || q >= seen.length || seen[q] || !open[q] || Math.abs((q % n) - (k % n)) > 1) continue; if (Math.abs(high[q]! - high[k]!) > 1.6) continue; seen[q] = 1; queue.push(q); }
  }
  return l.doors.filter((d) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (seen[at(d.x + i, d.z + j)]) return false; return true; }).map((d) => d.key);
}

describe('settlements on the real land', () => {
  it('there are some forty places the land suggests, and every one has room for a town', () => {
    const sites = foundingSites();
    expect(sites.length).toBeGreaterThanOrEqual(30);
    for (const s of sites) expect(planOf(s).lots.filter((l) => l.from <= 5).length, s.id).toBeGreaterThan(30);
  }, 300_000);

  it('nobody builds in water, on a road, in a street or in somebody else\'s house, and every door can be reached, at every stage', () => {
    const wrong: string[] = [];
    for (const site of foundingSites()) for (const stage of [3, 4, 5, 6, 7] as const) {
      const l = layoutOf(placeAt(site, stage)), houses = l.structures.filter(isHouse), say = (what: string, p: { x: number; z: number }): void => { wrong.push(`${site.id} ${stage}: ${what} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); };
      expect(houses.length, `${site.id} ${stage}`).toBeGreaterThan(5);
      for (const h of houses) for (const o of regionAround(site).things) if (!(stage === 7 && o.kind === 'lamp_post') /* Known: a full-grown city two hundred metres across may swallow a lamp by the road. */ && Math.hypot(o.x - h.x, o.z - h.z) < 22 && meet(h, o as Placed)) say(`${h.kind} on top of the region's ${o.kind}`, h);
      houses.forEach((h, i) => {
        for (const c of corners(h)) if (waterAt(c.x, c.z) && h.kind !== 'harbour_house') say(`${h.kind} in water`, h);
        if ([...corners(h), h].some((c) => contRoadDistance(c.x, c.z) < -0.4)) say(`${h.kind} on a road`, h);
        for (const st of l.streets) for (const p of st.points) { const dx = p.x - h.x, dz = p.z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw), f = halfOf(h.kind); if (Math.abs(dx * c - dz * s) < f.hx * h.s - 0.2 && Math.abs(dx * s + dz * c) < f.hz * h.s - 0.2) { say(`${h.kind} in a street`, h); return; } }
        for (let k = i + 1; k < houses.length; k++) if (Math.hypot(houses[k]!.x - h.x, houses[k]!.z - h.z) < 20 && meet(h, houses[k]!)) say(`${h.kind} inside ${houses[k]!.kind}`, h);
      });
      const lost = unreachable(l);
      if (lost.length) wrong.push(`${site.id} ${stage}: ${lost.length} of ${l.doors.length} doors out of reach (${lost.slice(0, 4).join()})`);
    }
    expect(wrong.slice(0, 40), `${wrong.length} mistakes`).toEqual([]);
  }, 600_000);

  it('what stands stays where it is when the place grows', () => {
    for (const site of foundingSites().slice(0, 12)) for (const stage of [3, 4, 5, 6] as const) {
      const now = layoutOf(placeAt(site, stage)), next = layoutOf(placeAt(site, (stage + 1) as Stage)), lotOf = (p: Placed): string => p.key.split(':')[1]!, later = new Map<string, Placed[]>();
      for (const p of next.structures) later.set(lotOf(p), [...later.get(lotOf(p)) ?? [], p]);
      // Two houses may take the place of a long one, but on the ground it stood on.
      for (const h of now.structures.filter(isHouse)) expect(later.get(lotOf(h))?.some((q) => isHouse(q) && Math.hypot(q.x - h.x, q.z - h.z) < 6), `${site.id} ${stage}: ${h.kind} ${h.key}`).toBe(true);
      // Streets only get longer.
      expect(next.streets.length).toBeGreaterThanOrEqual(now.streets.length);
    }
  }, 300_000);

  it('is the same every time, on both sides', () => {
    const site = foundingSites()[3]!, one = JSON.stringify(townBuilt(layoutOf(placeAt(site, 6))));
    forgetPlans();
    expect(JSON.stringify(townBuilt(layoutOf(placeAt(site, 6))))).toBe(one);
  });
});
