import { contHeight, realmCell, waterAt, type Structure } from '@frontier/shared';
import { BUILDINGS, newSettlement, planOf, setStage, townBuilt, type BuildingId, type SettlementState, type Stage, type TownLayout } from '@frontier/shared/settlements';
import { keepsNear } from '../src/world/settlements/regions.ts';

/** A town on a founding site with everything built that fits, and which of its doors one can walk to. For the test and for scripts/settle/towns.ts. */

/** What the regions have put down around a place. */
const around = new Map<string, { keeps: ReturnType<typeof keepsNear>; things: Structure[] }>();
export function regionAround(s: { id: string; x: number; z: number }): { keeps: ReturnType<typeof keepsNear>; things: Structure[] } {
  let a = around.get(s.id);
  if (!a) { const things: Structure[] = []; for (let cx = Math.floor((s.x - 260) / 64); cx <= Math.floor((s.x + 260) / 64); cx++) for (let cz = Math.floor((s.z - 260) / 64); cz <= Math.floor((s.z + 260) / 64); cz++) things.push(...realmCell(cx, cz).structures); around.set(s.id, a = { keeps: keepsNear(s.x, s.z), things }); }
  return a;
}

export function placeAt(site: { id: string; x: number; z: number; yaw: number; region: SettlementState['region'] }, stage: Stage, planned = true): SettlementState {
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
/** Which doors can be walked to from the hearth, between the walls that both sides bump into. */
export function unreachable(l: TownLayout): string[] {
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
  // Between two walls a gap of a metre and a half may fall through a net of one metre. So whoever is not found is looked for again, with the same
  // body in steps of a quarter: does he get from his door to anywhere the net has reached?
  const near = (d: { x: number; z: number }): boolean => {
    const F = 0.25, W = 49, H = 24, walls = colliders.filter((c) => Math.hypot(c.x - d.x, c.z - d.z) < 9 + (c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz))), been = new Uint8Array(W * W), todo = [H * W + H]; been[todo[0]!] = 1;
    const shut = (x: number, z: number): boolean => walls.some((c) => { const dx = x - c.x, dz = z - c.z; if (c.k === 'circle') return Math.hypot(dx, dz) < c.r + BODY; const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.hypot(Math.max(0, Math.abs(dx * k - dz * s) - c.hx), Math.max(0, Math.abs(dx * s + dz * k) - c.hz)) < BODY; });
    for (let q = todo.pop(); q !== undefined; q = todo.pop()) {
      const i = q % W, k = Math.floor(q / W), x = d.x + (i - H) * F, z = d.z + (k - H) * F, c = at(x, z); if (seen[c] && Math.hypot((c % n) + cx - R - x, Math.floor(c / n) + cz - R - z) < 0.2) return true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const o = (k + b) * W + i + a, x1 = x + a * F, z1 = z + b * F; if (i + a < 0 || i + a >= W || k + b < 0 || k + b >= W || been[o]) continue; been[o] = 1; const w = waterAt(x1, z1); if (!shut(x1, z1) && !(w && w.depth > 1.2) && Math.abs(contHeight(x1, z1) - contHeight(x, z)) < 0.5) todo.push(o); }
    }
    return false;
  };
  return l.doors.filter((d) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (seen[at(d.x + i, d.z + j)]) return false; return !near(d); }).map((d) => d.key);
}
