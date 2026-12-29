import { performance } from 'node:perf_hooks';
import { AT_HOME, CLASS_IDS, CONTINENT, contRoadDistance, contSlope, fullSet, mulberry32, regionAt, resolveCollisions, taughtBy, waterAt } from '@frontier/shared';
import { FRONT_PLAN } from '@frontier/shared/frontline';
import { armyOf, callArmy, sendAt } from '../../packages/server/src/dev/army.ts';
import { buildSnapshot, collectEvents, createView, primeView, type ClientView } from '../../packages/server/src/net/snapshots.ts';
import { removeEntity, type Zone } from '../../packages/server/src/sim/zone.ts';
import { enqueueCommands } from '../../packages/server/src/sim/control.ts';
import { tickWorld } from '../../packages/server/src/sim/world.ts';
import { timeSystems } from '../../packages/server/src/sim/tick.ts';
import { recalcStats } from '../../packages/server/src/sim/combat/progression.ts';
import { refreshBuild } from '../../packages/server/src/world/talents.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createArena, type SimPlayer } from './arena.ts';
import { yard } from './yard.ts';

/**
 * A great battle in the real simulation, without sockets: thirty people in one place and hundreds of soldiers who are all awake. Says what a step
 * costs, part by part, and what each of them is sent. Whoever falls is replaced at the back, so there are always as many.
 *   WORLD=frontline npx tsx tests/bots/battle.ts [--foes=300,600,1000] [--players=30] [--seconds=20] [--how=throng,camp,place] [--at=280,1130] [--parts] [--json]
 * `throng`: every single one of them is after somebody. `camp`: they stand about in squads all round, and only whoever is near is fought.
 */
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or;
const PLAYERS = Number(arg('players', '30')), SECONDS = Number(arg('seconds', '20')), WARM_S = Number(arg('warm', '12'));
export type How = 'throng' | 'camp' | 'place';
/** `place`: nobody is called, the thirty stand where --at says, among whoever lives there. */
const AT = arg('at', '280,1130').split(',').map(Number);
const at = (sorted: readonly number[], share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0, mean = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), r2 = (v: number): number => Math.round(v * 100) / 100;

/** Dry and fairly level ground for `r` metres round, far from any place: the nearest such to the middle of the land. */
export function openGround(r = 110): { x: number; z: number } {
  let best = { x: 0, z: 0 }, worst = Infinity;
  const { minX, maxX, minZ, maxZ } = CONTINENT.bounds;
  for (let x = minX + 200; x < maxX - 200; x += 90) for (let z = minZ + 200; z < maxZ - 200; z += 90) {
    if (!regionAt(x, z) || FRONT_PLAN.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < n.r + r + 60)) continue;
    let bad = contRoadDistance(x, z) < 30 ? 1 : 0;
    for (let i = 0; i < 60 && bad < worst; i++) { const a = i * 2.399963, d = r * Math.sqrt((i + 0.5) / 60), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (waterAt(px, pz)) bad += 3; else bad += Math.max(0, contSlope(px, pz, 3) - 0.12) * 4; }
    if (bad < worst) { worst = bad; best = { x, z }; }
  }
  return best;
}

export interface Battle { how: How; foes: number; players: number; step: { mean: number; p50: number; p95: number; max: number }; world: number; telling: number; parts: [string, number][]; made: [string, number][]; kbs: { mean: number; most: number }; known: number; afar: number; awake: number; fighting: number; kills: number; casts: number }

export function battle(how: How, foes: number, seed = 1): Battle {
  const a = createArena(CONTINENT, seed, { start: 'continent' }), zone: Zone = a.zone, mid = how === 'place' ? { x: AT[0]!, z: AT[1]! } : openGround(), team: SimPlayer[] = [], views = new Map<SimPlayer, ClientView>();
  for (let i = 0; i < PLAYERS; i++) {
    const s = a.join(CLASS_IDS[i % CLASS_IDS.length]!), w = 11 * Math.sqrt((i + 0.5) / PLAYERS), p = resolveCollisions(zone.collision, mid.x + Math.sin(i * 2.399963) * w, mid.z + Math.cos(i * 2.399963) * w, 0.5);
    Object.assign(s.p.move, { x: p.x, z: p.z, y: zone.collision.height(p.x, p.z) }); zone.grid.update(s.p); s.p.god = true; s.p.skills = taughtBy(s.p.classId, 12); s.p.inv = { ...s.p.inv, gear: fullSet(s.p.classId, 14, 'uncommon', mulberry32(i + 1), (q) => `${q}${i}`, { role: 'damage' }) }; refreshBuild(s.p); recalcStats(s.p);
    team.push(s); const v = createView(); primeView(v, s.p); views.set(s, v);
  }
  // Everything planted before anybody looks at the clock.
  for (let i = 0; i < 400; i++) a.run(50);
  // Round about, four fronts of them.
  const come = how === 'throng', put = (n: number, far: number): void => { for (let k = 0; k < 4; k++) callArmy(zone, { x: mid.x, z: mid.z, yaw: (k * Math.PI) / 2 + zone.rng() * 0.5 }, Math.ceil(n / 4), { come, foes: team.map((s) => s.p.id), ahead: far, tier: 2 }); };
  if (how !== 'place') put(foes, how === 'camp' ? 16 : 24);
  const homes = team.map((s) => ({ x: s.p.move.x, z: s.p.move.z })), next = team.map((_, i) => i * 40), prey = new Map<SimPlayer, number>(), kits = team.map((s) => Object.keys(s.p.build.known));
  let step = 0, kills = 0, casts = 0;
  const think = (): void => {
    step++;
    team.forEach((s, i) => {
      if ((step + i) % 2) return;
      const { p } = s, home = homes[i]!; let foe = zone.enemies.get(prey.get(s) ?? -1);
      if (!foe || foe.state === 'dead' || foe.state === 'evade' || step % 40 === i % 40) {
        let near = 34; foe = undefined;
        for (const e of zone.grid.query(p.move.x, p.move.z, 34, [])) { if (e.kind !== 'enemy' || e.state === 'dead' || e.state === 'evade') continue; const d = Math.hypot(e.move.x - p.move.x, e.move.z - p.move.z); if (d < near) { near = d; foe = e; } }
        if (foe) { prey.set(s, foe.id); s.attack(foe.id); }
      }
      if (!foe) { if (Math.hypot(home.x - p.move.x, home.z - p.move.z) > 2) s.walkTo(home.x, home.z); else s.halt(); return; }
      const d = Math.hypot(foe.move.x - p.move.x, foe.move.z - p.move.z), reach = p.classId === 'warrior' ? 2.4 : 22; s.face(foe.id);
      if (d > reach) s.walkTo(foe.move.x, foe.move.z); else s.halt();
      if (a.now >= next[i]!) { next[i] = a.now + 1150; const kit = kits[i]!; s.cast(kit[Math.floor(a.now / 1150 + i) % kit.length]!, foe.id); casts++; }
    });
    // As many as ever, and they come from behind.
    if (step % 10 === 0 && how !== 'place') { const have = armyOf(zone).length; if (have < foes - 3) { kills += foes - have; const k = Math.floor(zone.rng() * 4); callArmy(zone, { x: mid.x, z: mid.z, yaw: (k * Math.PI) / 2 }, foes - have, { come, foes: team.map((s) => s.p.id), ahead: how === 'camp' ? 22 : 46, tier: 2 }); } if (come) for (const e of armyOf(zone)) if (e.state === 'idle') sendAt(zone, e, team[e.id % team.length]!.p.id); }
  };
  const parts = new Map<string, number>(), worlds: number[] = [], tells: number[] = [], steps: number[] = [], bytes = new Map<SimPlayer, number>(), known: number[] = [], afar: number[] = [], awake: number[] = [], fighting: number[] = [], total = Math.round((SECONDS * 1000) / 50);
  /** What the bytes of one of them are made of. */
  const kinds = new Map<string, number>(), weigh = (text: string): void => { const m = JSON.parse(text) as Record<string, unknown>; for (const [k, v] of Object.entries(m)) { if (k === 'ev') for (const e of v as { e: string }[]) kinds.set(`ev ${e.e}`, (kinds.get(`ev ${e.e}`) ?? 0) + JSON.stringify(e).length); else if (k === 'upd') for (const u of v as Record<string, unknown>[]) { let rest = 0; for (const [f, w] of Object.entries(u)) { const n = f.length + 4 + JSON.stringify(w).length; if (['id', 'x', 'z', 'yaw', 'h', 'spd'].includes(f)) kinds.set('feet', (kinds.get('feet') ?? 0) + n); else { rest += n; kinds.set(`upd ${f}`, (kinds.get(`upd ${f}`) ?? 0) + n); } } void rest; } else kinds.set(k, (kinds.get(k) ?? 0) + JSON.stringify(v).length); } };
  const tell = (count: boolean): number => {
    const t = performance.now();
    for (const [s, v] of views) { collectEvents(v, zone, s.p); const text = buildSnapshot(v, zone, s.p); if (count) { bytes.set(s, (bytes.get(s) ?? 0) + text.length); if (s === team[4]) weigh(text); } }
    return performance.now() - t;
  };
  /** A step in the order in which a server does it: what people have sent, the world, then everybody is told. */
  const run = (n: number, count: boolean): void => {
    for (let i = 0; i < n; i++) {
      think();
      for (const { p, input } of team) for (let k = 1; k <= 3; k++) enqueueCommands(p.control, [[p.control.receivedSeq + 1, input.mx, input.mz, input.yaw, 0, undefined]], a.now + (k * 50) / 3);
      if (count) timeSystems((sys, _z, ms) => { parts.set(sys, (parts.get(sys) ?? 0) + ms); });
      const t = performance.now(); tickWorld(a.world, a.now + 50); const took = performance.now() - t;
      timeSystems(null);
      for (const f of zone.faults.splice(0)) throw new Error(`${f.what} failed for ${f.e?.name}`, { cause: f.err });
      const told = tell(count); zone.events.length = 0;
      for (const s of team) s.p.outbox.length = 0;
      if (count) { worlds.push(took); tells.push(told); steps.push(took + told); known.push(mean([...views.values()].map((v) => v.known.size))); afar.push(mean([...views.values()].map((v) => v.afar.size))); awake.push(zone.awake.size); let c = 0; for (const e of zone.awake.values()) if (e.state === 'combat') c++; fighting.push(c); }
    }
  };
  run((WARM_S * 1000) / 50, false); kills = 0; casts = 0; run(total, true);
  const sorted = [...steps].sort((x, y) => x - y), rates = [...bytes.values()].map((b) => b / 1024 / SECONDS);
  for (const e of [...zone.enemies.values()]) removeEntity(zone, e.id);
  return { how, foes, players: PLAYERS, step: { mean: r2(mean(steps)), p50: r2(at(sorted, 0.5)), p95: r2(at(sorted, 0.95)), max: r2(at(sorted, 1)) }, world: r2(mean(worlds)), telling: r2(mean(tells)), parts: [...parts].map(([k, v]) => [k, r2(v / total)] as [string, number]).sort((x, y) => y[1] - x[1]).slice(0, 9), made: [...kinds].map(([k, v]) => [k, r2(v / 1024 / SECONDS)] as [string, number]).sort((x, y) => y[1] - x[1]).slice(0, 12), kbs: { mean: Math.round(mean(rates)), most: Math.round(Math.max(...rates)) }, known: Math.round(mean(known)), afar: Math.round(mean(afar)), awake: Math.round(mean(awake)), fighting: Math.round(mean(fighting)), kills, casts };
}

if (process.argv[1]?.endsWith('battle.ts')) {
  if (AT_HOME) throw new Error('WORLD=frontline, or there is no army');
  installRealLand();
  const g = openGround(); console.log(`open ground at ${Math.round(g.x)}, ${Math.round(g.z)}; yard ${yard().toFixed(2)} ms`);
  for (const how of arg('how', 'throng,camp').split(',') as How[]) for (const n of arg('foes', '300,600,1000').split(',').map(Number)) {
    const b = battle(how, n);
    console.log(process.argv.includes('--json') ? JSON.stringify(b) : `${how} ${n} with ${b.players}: step ${b.step.mean} ms (median ${b.step.p50}, p95 ${b.step.p95}, most ${b.step.max}) = world ${b.world} + telling ${b.telling}; ${b.kbs.mean} kB/s each (most ${b.kbs.most}); near ${b.known}, afar ${b.afar}, awake ${b.awake}, fighting ${b.fighting}, fallen ${b.kills}\n   ${b.parts.map(([k, v]) => `${k} ${v}`).join(', ')}\n   kB/s of one: ${b.made.map(([k, v]) => `${k} ${v}`).join(', ')}`);
  }
  process.exit(0);
}
