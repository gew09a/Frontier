import { ENEMIES, contHeight, structureColliders, waterAt, walkable, holdLayout, type HoldPlace } from './shared.ts';

/**
 * What is wrong with a hold on the ground it has: whether one gets on foot from its door to whoever commands it, and to everything else.
 * For scripts/host/lay.ts, which draws them, and scripts/settle/holds.ts, which moves them. `climb`: how steep a metre may be; 0.84 where the rule for walls holds.
 */
export function troubles(def: HoldPlace, lay: ReturnType<typeof holdLayout>, owner = 'host', climb = 1.1): { say: string[]; reached: boolean } {
  const out: string[] = [], say = (m: string): void => { out.push(m); }, solid = structureColliders(lay.structures), H = def.kind === 'kiln' ? 340 : Math.ceil(def.r * 1.7 + 26), n = H * 2 + 1;
  const free = (x: number, z: number, r = 0.45): boolean => solid.every((c) => { const dx = x - c.x, dz = z - c.z; if (c.k === 'circle') return dx * dx + dz * dz > (c.r + r) ** 2; const co = Math.cos(c.yaw), si = Math.sin(c.yaw); return Math.abs(dx * co - dz * si) > c.hx + r || Math.abs(dx * si + dz * co) > c.hz + r; });
  // From the door to the captain, on foot, a metre at a time.
  const ok = new Uint8Array(n * n), seen = new Uint8Array(n * n), hs = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = def.x + i - H, z = def.z + j - H; hs[j * n + i] = contHeight(x, z); const w = waterAt(x, z); ok[j * n + i] = walkable(x, z) && !(w?.kind === 'lava' && w.depth > 0.15) && free(x, z) ? 1 : 0; }
  const cell = (x: number, z: number): number => { let best = -1, d = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = Math.round(x - def.x + H) + i, b = Math.round(z - def.z + H) + j; if (a < 0 || b < 0 || a >= n || b >= n || !ok[b * n + a]) continue; if (i * i + j * j < d) { d = i * i + j * j; best = b * n + a; } } return best; };
  { const f = lay.things.find((t) => t.kind === 'fire'); if (f) for (const g of lay.gates) if (Math.hypot(g.x - f.x, g.z - f.z) < 4.5) say('the fire stands in a gateway'); }
  const queue = [cell(lay.door.x, lay.door.z)]; if (queue[0]! < 0) say('nobody can stand at the door'); else seen[queue[0]!] = 1;
  while (queue.length) { const q = queue.pop()!; if (q < 0) continue; for (const d of [1, -1, n, -n]) { const o = q + d; if (o < 0 || o >= n * n || seen[o] || !ok[o] || Math.abs(hs[o]! - hs[q]!) > climb) continue; seen[o] = 1; queue.push(o); } }
  const can = (x: number, z: number): boolean => { const c = cell(x, z); return c >= 0 && seen[c] === 1; };
  let reached = true; for (const s of lay.spawns) if (!can(s.x, s.z)) { if (s.role === 'captain') reached = false; say(`cannot get to ${s.key} ${ENEMIES[s.enemy].name}`); } for (const t of lay.things) if (!can(t.x + Math.sin(t.yaw) * 1.8, t.z + Math.cos(t.yaw) * 1.8) && !can(t.x - Math.sin(t.yaw) * 1.8, t.z - Math.cos(t.yaw) * 1.8) && !can(t.x + 1.8, t.z) && !can(t.x - 1.8, t.z)) say(`cannot get to ${t.key}`);
  if (owner === 'host') { if (!lay.spawns.some((s) => s.role === 'captain')) say('no captain'); if (!lay.things.some((t) => t.kind === 'fire')) say('no fire'); const want2 = { watch: [3, 7], camp: [6, 13], toll: [4, 9], works: [6, 15], fort: [14, 26], stronghold: [28, 64], kiln: [60, 200] }[def.kind]; if (lay.spawns.length < want2[0]! || lay.spawns.length > want2[1]!) say(`${lay.spawns.length} soldiers`); }
  const wet = lay.structures.filter((q) => (waterAt(q.x, q.z)?.depth ?? 0) > 1.5).length; if (wet) say(`${wet} pieces in deep water`);
  return { say: out, reached };
}
