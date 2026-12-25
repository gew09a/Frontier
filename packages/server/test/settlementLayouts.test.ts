import { beforeAll, describe, expect, it } from 'vitest';
import { FOOTPRINTS, contHeight, contRoadDistance, realmCell, waterAt, type Structure } from '@frontier/shared';
import {
  BUILDINGS, foundingSites, forgetLayouts, forgetPlans, halfOf, layoutOf, layoutWithin, newSettlement, planOf, setStage, townBuilt,
  type BuildingId, type Placed, type SettlementState, type Stage, type TownLayout,
} from '@frontier/shared/settlements';
import { withinRim } from '@frontier/shared/town';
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

function placeAt(site: { id: string; x: number; z: number; yaw: number; region: SettlementState['region'] }, stage: Stage, planned = true): SettlementState {
  const s = newSettlement({ ...site, origin: 'site', name: 'Testing' });
  s.keeps = regionAround(site).keeps;
  setStage(s, stage);
  if (!planned) return s;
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
const isHouse = (p: Placed): boolean => { const h = halfOf(p.kind), f = FOOTPRINTS[p.kind]; return p.key !== '' && f.k !== 'none' && f.h > 2.4 && !WALL.test(p.kind) && p.kind !== 'grand_spire' && h.hx * h.hz * p.s * p.s > 5 && !['quay', 'jetty', 'bridge', 'field', 'garden', 'steps', 'boat', 'market', 'fountain', 'worksite', 'dock', 'rowboat'].includes(p.kind); };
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
    // Ground for people, and for whatever the steward will want: as much as there has always been.
    for (const s of sites) { const p = planOf(s); expect(p.base.plots.filter((l) => l.from <= 5).length, s.id).toBeGreaterThan(25); expect(p.lots.filter((l) => l.kind === 'm').length, s.id).toBeGreaterThan(4); expect(p.lots.some((l) => l.kind === 'l'), s.id).toBe(true); }
  }, 300_000);

  it('nobody builds in water, on a road, in a street or in somebody else\'s house, and every door can be reached, at every stage', () => {
    const wrong: string[] = [], hamlets: number[] = [];
    for (const site of foundingSites()) for (const stage of [3, 4, 5, 6, 7] as const) {
      const l = layoutOf(placeAt(site, stage)), houses = l.structures.filter(isHouse), say = (what: string, p: { x: number; z: number }): void => { wrong.push(`${site.id} ${stage}: ${what} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`); };
      // On the pass in the Wyrmspine there is room for four at first; everywhere else six and more.
      expect(houses.length, `${site.id} ${stage}`).toBeGreaterThan(site.id === 'wyrmspine_founding_1' && stage < 5 ? 3 : 5); if (stage === 3) hamlets.push(houses.length);
      for (const h of houses) for (const o of regionAround(site).things) if (!(stage === 7 && o.kind === 'lamp_post') /* Known: a full-grown city two hundred metres across may swallow a lamp by the road. */ && Math.hypot(o.x - h.x, o.z - h.z) < 22 && meet(h, o as Placed)) say(`${h.kind} on top of the region's ${o.kind}`, h);
      houses.forEach((h, i) => {
        for (const c of corners(h)) if (waterAt(c.x, c.z) && h.kind !== 'harbour_house') say(`${h.kind} in water`, h);
        // Where the land's road has become a street of the town it is as wide as the town leaves it: that the street is free is asked below.
        if ([...corners(h), h].some((c) => contRoadDistance(c.x, c.z) < -0.4 && !l.streets.some((st) => st.points.some((q) => Math.hypot(q.x - c.x, q.z - c.z) < st.half + 5)))) say(`${h.kind} on a road`, h);
        for (const st of l.streets) for (const p of st.points) { const dx = p.x - h.x, dz = p.z - h.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw), f = halfOf(h.kind); if (Math.abs(dx * c - dz * s) < f.hx * h.s - 0.2 && Math.abs(dx * s + dz * c) < f.hz * h.s - 0.2) { say(`${h.kind} in a street`, h); return; } }
        for (let k = i + 1; k < houses.length; k++) if (Math.hypot(houses[k]!.x - h.x, houses[k]!.z - h.z) < 20 && meet(h, houses[k]!)) say(`${h.kind} inside ${houses[k]!.kind}`, h);
      });
      const lost = unreachable(l);
      if (lost.length) wrong.push(`${site.id} ${stage}: ${lost.length} of ${l.doors.length} doors out of reach (${lost.slice(0, 4).join()})`);
    }
    // "About eight houses" is what the page of a hamlet promises.
    expect(hamlets.reduce((n, h) => n + h, 0) / hamlets.length).toBeGreaterThan(7);
    expect(wrong.slice(0, 120), `${wrong.length} mistakes`).toEqual([]);
  }, 600_000);

  it('is one town that grows: green, board, well and stone stay, a lane becomes a street, a farm becomes plots', () => {
    const wrong: string[] = [];
    for (const site of foundingSites().filter((_, i) => i % 3 === 0)) {
      let last: TownLayout | null = null;
      for (const stage of [1, 2, 3, 4, 5, 6, 7] as const) {
        const l = layoutOf(placeAt(site, stage)), say = (what: string): void => { wrong.push(`${site.id} ${stage}: ${what}`); };
        if (last) {
          const at = (q: TownLayout, k: string): Placed | undefined => q.structures.find((s) => s.kind === k), was = last, near = (a: { x: number; z: number }, b: { x: number; z: number }, d: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) < d;
          for (const k of ['notice_board', 'well', 'statue', 'fountain', 'waystone', 'stocks'] as const) { const a = at(was, k), b = at(l, k); if (a && (!b || !near(a, b, 0.01))) say(`the ${k} has moved`); }
          expect(l.plan).toBe(was.plan);
          // Whatever the steward has built stands where it stood, to the metre.
          for (const [k, q] of was.fronts) { const now = l.fronts.get(k); if (!now || !near(now, q, k === 'market' ? 0.01 : 3)) say(`${k} has moved`); }
          // Somebody's house may give way to a better one, but the ground stays built on.
          for (const h of was.structures.filter((p) => isHouse(p) && p.kind !== 'byre' && p.kind !== 'tent')) if (!l.structures.some((q) => isHouse(q) && near(q, h, 14))) say(`nobody lives where the ${h.kind} stood at ${h.x.toFixed(0)}, ${h.z.toFixed(0)}`);
          if (l.streets.length < was.streets.length) say('a street has gone');
        }
        last = l;
      }
    }
    expect(wrong.slice(0, 30), `${wrong.length} mistakes`).toEqual([]);
  }, 600_000);

  it('shows whoever stands on its green what it has become: a belfry, a minster over the roofs, and then a great tower too', () => {
    const wrong: string[] = [], seen: Record<string, number[]> = {}; let gates = 0, without = 0;
    for (const site of foundingSites()) for (const stage of [4, 5, 6, 7] as const) {
      const l = layoutOf(placeAt(site, stage)), m = l.town!.market!, n = (k: string): number => l.structures.filter((s) => s.kind === k).length, say = (what: string): void => { wrong.push(`${site.id} ${stage}: ${what}`); };
      if (n('town_hall') !== (stage >= 5 ? 1 : 0)) say(`${n('town_hall')} town halls`);
      // At the edge of a cliff nobody builds a church, there the tower is finished sooner.
      if (stage < 6 ? n('minster') + n('great_tower') > 0 : n('minster') + n('great_tower') < 1) say(`${n('minster')} minsters, ${n('great_tower')} towers`);
      if (stage === 7) { if (n('great_tower') !== 1) say('no great tower'); if (n('merchant_house') < (site.id === 'wyrmspine_founding_1' ? 2 : 4) /* On the pass there is little room round the market. */) say(`${n('merchant_house')} rich houses`); if (n('great_gate')) gates++; if (!n('minster')) without++; } else if (n('great_gate') + n('merchant_house')) say('too grand for its stage');
      if (stage < 5) continue;
      // From where one can stand, over the roofs between: is a quarter of it to be seen?
      const tall = l.structures.filter((s) => { const f = FOOTPRINTS[s.kind]; return f.k !== 'none' && f.h > 3; }).map((s) => { const f = FOOTPRINTS[s.kind] as { h: number }, h = halfOf(s.kind); return { s, hx: h.hx * s.s, hz: h.hz * s.s, top: contHeight(s.x, s.z) + f.h * s.s, c: Math.cos(s.yaw), n: Math.sin(s.yaw) }; });
      const free: { x: number; z: number }[] = []; for (let x = -42; x <= 42; x += 6) for (let z = -42; z <= 42; z += 6) { const p = { x: m.x + x, z: m.z + z }; if (withinRim(m.rim, p.x, p.z) && !tall.some((b) => Math.hypot(p.x - b.s.x, p.z - b.s.z) < Math.max(b.hx, b.hz) + 0.5)) free.push(p); }
      const sees = (p: { x: number; z: number }, to: Placed): boolean => { const y0 = contHeight(p.x, p.z) + 1.9, y1 = contHeight(to.x, to.z) + (FOOTPRINTS[to.kind] as { h: number }).h * 0.8, d = Math.hypot(to.x - p.x, to.z - p.z); for (let q = 1.5; q < d - 1; q++) { const x = p.x + ((to.x - p.x) * q) / d, z = p.z + ((to.z - p.z) * q) / d, y = y0 + ((y1 - y0) * q) / d; if (contHeight(x, z) > y || tall.some((b) => b.s !== to && y < b.top && Math.abs((x - b.s.x) * b.c - (z - b.s.z) * b.n) < b.hx && Math.abs((x - b.s.x) * b.n + (z - b.s.z) * b.c) < b.hz)) return false; } return true; };
      for (const k of ['town_hall', 'minster', 'great_tower'] as const) { const to = l.structures.find((s) => s.kind === k); if (to && free.length) (seen[`${k} ${stage}`] ??= []).push(free.filter((p) => sees(p, to)).length / free.length); }
    }
    const mean = (k: string): number => seen[k]!.reduce((a, b) => a + b, 0) / seen[k]!.length;
    expect(wrong.slice(0, 30), `${wrong.length} mistakes`).toEqual([]);
    expect(without).toBeLessThan(3); expect(gates).toBeGreaterThan(35);
    expect(mean('town_hall 5')).toBeGreaterThan(0.85); expect(mean('minster 6')).toBeGreaterThan(0.5); expect(mean('minster 7')).toBeGreaterThan(0.4); expect(mean('great_tower 7')).toBeGreaterThan(0.25);
  }, 600_000);

  it('is worked out in pieces that no tick feels', () => {
    forgetPlans(); forgetLayouts();
    // Computing time, not the clock: other people use this machine as well. The best of two, because the first one is still being compiled.
    const cpu = (): number => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; }, worst: number[] = [];
    for (const round of [0, 1]) { forgetPlans(); forgetLayouts(); let i = 0, last = cpu(); const more = (): boolean => { const c = cpu(); if (round === 0) worst.push(c - last); else worst[i] = Math.min(worst[i] ?? 1e9, c - last); i++; last = cpu(); return true; }; layoutWithin(placeAt(foundingSites()[4]!, 7, false), more); }
    expect(Math.max(...worst)).toBeLessThan(50);
  }, 200_000);

  it('is the same every time, on both sides', () => {
    const site = foundingSites()[3]!, one = JSON.stringify(townBuilt(layoutOf(placeAt(site, 6))));
    forgetPlans();
    expect(JSON.stringify(townBuilt(layoutOf(placeAt(site, 6))))).toBe(one);
  });
});
