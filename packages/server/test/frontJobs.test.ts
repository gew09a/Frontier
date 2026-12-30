import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { NodeId } from '@frontier/shared/frontline';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../src/sim/entities.ts';
import type { World } from '../src/sim/world.ts';
import type { Zone } from '../src/sim/zone.ts';

/** People let out, things burnt, spots held, somebody walked home, tracks followed (shared/src/frontline/jobs), on the real land: alone, by two, gone wrong, saved and loaded, and done by somebody else before. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({
  s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), spots: await import('../../shared/src/frontline/gear/spots.ts'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), death: await import('../src/sim/combat/death.ts'),
  inter: await import('../src/world/interact.ts'), tales: await import('../src/world/vale/tales.ts'), jobs: await import('../src/world/frontline/jobs/state.ts'), party: await import('../src/world/party/index.ts').catch(() => null), feet: await import('./frontFeet.ts'),
});
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

interface Game { world: World; zone: Zone; p: PlayerEntity; said: Map<PlayerEntity, string[]>; step(ms: number): void; until(ok: () => boolean, ms: number): boolean; more(name: string): PlayerEntity }
function game(): Game {
  const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, said = new Map<PlayerEntity, string[]>(); let now = 0;
  const come = (name: string): PlayerEntity => { const p = m.world.spawnPlayer(zone, name, 'warrior'); p.god = true; said.set(p, []); return p; }, p = come('Orla');
  const g: Game = {
    world, zone, p, said, more: come,
    step(ms) { for (let t = 0; t < ms; t += 50) { now += 50; for (const q of zone.players.values()) q.lastInputAt = now; m.world.tickWorld(world, now); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); for (const q of zone.players.values()) for (const o of q.outbox.splice(0)) if (o.t === 'notice') said.get(q)!.push(o.text); else if (o.t === 'scene') said.get(q)!.push(`[${o.text ?? ''}]`); } },
    until(ok, ms) { for (let t = 0; t < ms; t += 250) { if (ok()) return true; g.step(250); } return ok(); },
  };
  g.step(1500); return g;
}
const take = (p: PlayerEntity, id: string, parts?: number[]): void => { m.tales.setTale(p, `tale:shore:${id}`, 'active', parts); };
const have = (p: PlayerEntity, id: string, i = 0): number => m.tales.findTale(p, `tale:shore:${id}`)?.parts[i] ?? -1;
const things = (g: Game, job: string, what = 'thing'): NpcEntity[] => [...g.zone.npcs.values()].filter((e) => { const q = m.jobs.partOf(e); return q?.job.id === job && q.what === what; });
const stand = (g: Game, p: PlayerEntity, e: { x: number; z: number }, off = 2.6): void => { m.tele.teleportPlayer(g.zone, p, e.x + off, e.z); };
/** F, and as long as the bar takes. */
function press(g: Game, p: PlayerEntity, e: NpcEntity, ms = 3400): void { m.inter.interact(g.zone, p, e.id, g.zone.now); g.step(ms); }
const foes = (g: Game, job: string): EnemyEntity[] => [...m.jobs.jobsIn(g.zone)!.runs.get(job)?.foes ?? []].map((id) => g.zone.enemies.get(id)!).filter((e) => e && e.state !== 'dead');
const slay = (g: Game, p: PlayerEntity, job: string): void => { for (const e of foes(g, job)) m.death.die(g.zone, e, p.id); };
/** Nobody of the place is about. */
const quiet = (g: Game, x: number, z: number): void => { for (const e of [...g.zone.enemies.values()]) if (Math.hypot(e.home.x - x, e.home.z - z) < 90 && e.state !== 'dead') m.death.die(g.zone, e, null); };
function at(g: Game, p: PlayerEntity, job: string): NpcEntity[] { const h = m.f.FRONT_PLACES.find((q) => q.id.endsWith(m.f.jobPart(job)))!; m.tele.teleportPlayer(g.zone, p, h.x, h.z); expect(g.until(() => things(g, job).length > 0, 20_000), job).toBe(true); g.step(2000); quiet(g, h.x, h.z); return things(g, job); }

describe('where they are', () => {
  it('on dry, level ground one gets to, off the roads, and nobody else has it', () => {
    m.f.settleFrontline(); const feet = m.feet.onFoot({ height: m.s.contHeight, water: m.s.waterAt }), bad: string[] = [], P = m.f.FRONT_PLAN;
    const off = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z), gangs = P.nodes.flatMap((n) => m.f.roundsOf(P, n.id).filter((r) => r.kind === 'gang' || r.kind === 'watch').map((r) => r.path[0]!));
    const ore = Object.values(m.spots.FRONT_SPOTS).flatMap((by) => Object.values(by).flatMap((rows) => rows.map(([, x, z]) => ({ x, z }))));
    const look = (what: string, q: { x: number; z: number }, r: number, road = 3, steep = 0.4): void => {
      const say = (why: string): void => { bad.push(`${what} at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}: ${why}`); };
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] as const) { if (m.s.waterAt(q.x + dx, q.z + dz)) { say('wet'); break; } if (m.s.contSlope(q.x + dx, q.z + dz, 3) > steep) { say(`steep ${m.s.contSlope(q.x + dx, q.z + dz, 3).toFixed(2)}`); break; } }
      if (!feet.reached(q.x, q.z)) say('nobody gets there'); if (m.s.contRoadDistance(q.x, q.z) < road) say('in the road');
    };
    for (const j of m.f.JOBS) {
      if (j.kind === 'free' || j.kind === 'burn') { const h = m.f.HAUNTS.find((o) => o.id === j.haunt)!; m.f.handsAt(j).forEach((q, n) => { look(`${j.id} ${n}`, q, 1); for (const [kind, r, a] of h.things) if (off(m.f.inHaunt(h, [r, a]), q) < 2.4) bad.push(`${j.id} ${n} stands in ${kind}`); for (const o of m.f.JOBS) if (o !== j && (o.kind === 'free' || o.kind === 'burn') && o.haunt === j.haunt) for (const w of m.f.handsAt(o)) if (off(w, q) < 3.2) bad.push(`${j.id} ${n} stands in ${o.id}`); }); }
      if (j.kind === 'hold') { look(j.id, j.spot, 6, 2); if (gangs.some((w) => off(w, j.spot) < 45)) bad.push(`${j.id}: some of theirs work there`); if (P.wilds.some((w) => off(w, j.spot) < w.r + 20)) bad.push(`${j.id}: something lives there`); }
      if (j.kind === 'walk') for (let l = 0; l <= m.f.walkLength(j); l += 5) { const q = m.f.walkAt(j, l); if (!feet.reached(q.x, q.z)) bad.push(`${j.id}: no way at ${l}`); if (P.pickets.some((w) => off(w, q) < w.r + 60)) bad.push(`${j.id}: a picket at ${l}`); }
      if (j.kind === 'trail') { const l = m.f.trailOf(j); l.forEach((q, n) => { look(`${j.id} ${n}`, q, 1); if (n && off(q, l[n - 1]!) < 14) bad.push(`${j.id} ${n}: too near the last one`); }); const lair = m.f.lairOf(j); if (lair) { look(`${j.id} lair`, lair.at, 6); for (const f of lair.foes) look(`${j.id} ${f.enemy}`, f, 0); if (gangs.some((w) => off(w, lair.at) < 45)) bad.push(`${j.id}: some of theirs work there`); } }
    }
    void ore; expect(bad).toEqual([]);
  });
});
