import { FRONT_PLAN, layout, mainGate, ringAt, layoutBuilt } from '@frontier/shared/frontline';
import { placeOf } from '../../shared/src/frontline/places/types.ts';
import { installRealLand } from '../src/world/land.ts';
installRealLand();
const st = (o: any = {}) => ({ phase: 'enemy', since: 0, until: null, weak: 0, captain: 'hidden', alert: 0, ready: 2, garrison: 0, growth: 0, goods: {}, plots: {}, ...o });
const list = [...FRONT_PLAN.nodes.filter((n) => placeOf(n) === 'town'), { ...FRONT_PLAN.nodes[6]!, place: 'warcamp' as const }];
for (const n of list) {
  const l = layout(n, st() as any, { fallen: [] }), f = (p: any) => `${(p.x - n.x).toFixed(0)},${(p.z - n.z).toFixed(0)}`, r = ringAt(n);
  console.log(n.name, placeOf(n), 'gate', mainGate(n, r.gates), f(r.gates[mainGate(n, r.gates)]!), 'banner', f(n.banner), 'captain', f(n.captain));
  console.log(' things', l.things.filter((t) => t.kind === 'street').map((t) => `${t.key} ${f(t)}`).join(' | '), 'stages', l.stages.map(f).join(' '));
  for (const k of [0, 1, 2]) { const c = [0, 1, 2, 3].map((a) => l.foes.filter((q) => q.key.startsWith(`st${k}.${a}.`))); console.log(` stage ${k}:`, c.map((q) => `${f(q[0])}${q[0]!.up ? '^' : ''} ${f(q[1])} ${f(q[2])}`).join(' | '), 'spacing', c.map((q, i) => Math.min(...c.filter((_, j) => j !== i).map((o) => Math.hypot(o[1]!.x - q[1]!.x, o[1]!.z - q[1]!.z))).toFixed(0)).join(' ')); }
  const near = (kind: string) => l.structures.filter((q) => q.kind === kind).map(f).join(' ');
  for (const k of ['barricade', 'scaffold', 'watch_kettle', 'host_beacon', 'great_bell', 'byre', 'rubble']) console.log('  ', k, near(k));
  const w = layoutBuilt(l).colliders; for (const q of l.foes) if (q.stage !== undefined && q.up === undefined) for (const c of w) { const dx = q.x - c.x, dz = q.z - c.z, d = c.k === 'circle' ? Math.hypot(dx, dz) - c.r : Math.hypot(Math.max(0, Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) - c.hx), Math.max(0, Math.abs(dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) - c.hz)) - 0.001; if (d < 0.3) console.log('   IN', q.key, c.tag, d.toFixed(2)); }
}
// Can one get to F? The nearest spot one can stand on, for every thing.
import { resolveCollisions, createCollisionWorld } from '@frontier/shared';
for (const n of list) { const l = layout(n, st() as any, { fallen: [] }), w = createCollisionWorld({ minX: n.x - 300, maxX: n.x + 300, minZ: n.z - 300, maxZ: n.z + 300 } as any, layoutBuilt(l).colliders, () => 0);
  for (const t of l.things.filter((q) => q.kind === 'street')) { let best = 99; for (let r = 0; r < 4; r += 0.25) for (let a = 0; a < 6.28; a += 0.3) { const x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, c = resolveCollisions(w, x, z, 0.4); if (Math.hypot(c.x - x, c.z - z) < 0.02) best = Math.min(best, r); } console.log(n.name, t.key, 'stand at', best.toFixed(2)); } }
