import { CLASS_IDS, CONTINENT, removeThreat } from '@frontier/shared';
import { idsOf, roundsOf, setDeep } from '@frontier/shared/frontline';
import { CROUCHED } from '../../packages/server/src/sim/ai/unseen.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { timeSystems } from '../../packages/server/src/sim/tick.ts';
import { behind, postsNear } from '../../packages/server/src/world/frontline/deep/front.ts';
import { deepIn } from '../../packages/server/src/world/frontline/deep/state.ts';
import { warIn } from '../../packages/server/src/world/frontline/war/state.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { createArena } from './arena.ts';
import { firstFor } from './alone.ts';
import { dress, strike } from './frontPower.ts';
import { GOOD } from './rotations.ts';

/**
 * What dozens of people behind their line cost the server: groups of four in many places at once, who go for whoever is near, are seen, told of and hunted.
 *   WORLD=frontline npx tsx tests/bots/frontDeepLoad.ts [people 40] [minutes 4]      DEEP=0 the same with the switch off
 *   LOW=1: nobody fights. All of them creep about crouched among theirs at once, and whoever is noticed is out of it again at once and goes on creeping
 *   LOW=0: the same people on the same ways, upright, and nobody notices them: what the crouching itself costs is what lies between the two
 */
const UNNOTICED = { unnoticed: true } as unknown as PlayerEntity['own'];
installRealLand(); const low = process.env.LOW, people = Number(process.argv[2] ?? 40), minutes = Number(process.argv[3] ?? 4), on = process.env.DEEP !== '0';
const a = createArena(CONTINENT, 2, { start: 'continent' }), { zone } = a; setDeep(on); const d = deepIn(zone), f = warIn(zone)!, /* Where somebody sits who could see one. */ posts = low !== undefined && f.war.front ? postsNear(f, 0, 0, 1e5).filter((o) => !o.id.includes('.') && behind(f, o.x, o.z)) : [], about: { x: number; z: number }[] = posts.length ? posts : idsOf(f.plan).flatMap((id) => roundsOf(f.plan, id)).filter((r) => (r.kind === 'watch' || r.kind === 'patrol' || r.kind === 'hunters') && behind(f, r.path[0]!.x, r.path[0]!.z)).map((r) => r.path[0]!), spots = Array.from({ length: Math.ceil(people / 4) }, (_, i) => about[(i * 5) % about.length]!);
const team = Array.from({ length: people }, (_, i) => { const s = a.join(CLASS_IDS[i % 3]!), at = spots[Math.floor(i / 4)]!; dress(s, { power: 140, rank: 10 }, i); teleportPlayer(zone, s.p, at.x + (i % 4) * 3, at.z, 0); return { s, at }; });
a.run(15_000, () => { for (const { s } of team) s.p.hp = s.p.stats.maxHp; });
const ms: number[] = [], part = new Map<string, number>(); let down = 0, signs = 0, runs = 0, hunts = 0, men = 0, awake = 0, was = d.count, fell = 0; timeSystems((k, _z, t) => { part.set(k, (part.get(k) ?? 0) + t); });
for (let t = 0; t < minutes * 1200; t++) {
  for (const { s, at } of team) {
    if (s.p.state === 'dead') { fell++; s.p.state = 'idle'; s.p.hp = s.p.stats.maxHp; } if (t % 4 !== s.p.id % 4) continue; if (s.p.hp < s.p.stats.maxHp * 0.3) s.p.hp = s.p.stats.maxHp;
    if (low !== undefined) {
      // Among those who stand about there, never nearer than somebody would dare; whoever has been noticed is forgotten on the spot, so that all sixty are down all the time.
      for (const e of zone.enemies.values()) if (e.threat.entries.has(s.p.id)) { removeThreat(e.threat, s.p.id); e.credit.clear(); } s.p.lastCombatAt = -Infinity; s.p.hp = s.p.stats.maxHp;
      if (low === '0') s.p.own = UNNOTICED; else if (!CROUCHED.has(s.p) && !s.p.self.combat) s.do({ t: 'front', do: 'crouch', on: true });
      const q = Math.sin(t / 260 + s.p.id) * 34, r = Math.cos(t / 340 + s.p.id * 0.7) * 34; s.walkTo(at.x + q, at.z + r); continue;
    }
    const near = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.threat.entries.has(s.p.id)), e = near.sort((x, y) => firstFor(x, s) - firstFor(y, s))[0];
    if (e) strike(a, s, e, near, GOOD, true); else { const q = Math.sin(t / 300 + s.p.id) * 70, r = Math.cos(t / 420 + s.p.id * 0.7) * 70; s.walkTo(at.x + q, at.z + r); }
  }
  // The same as arena.run, but with the clock on it and nothing of the bots in the number.
  const t0 = performance.now(); let used = 0; a.run(50, () => { used = performance.now(); }); ms.push(performance.now() - Math.max(t0, used));
  runs = Math.max(runs, d.runs.length); hunts = Math.max(hunts, d.hunts.length); men = Math.max(men, d.hunts.reduce((n, h) => n + h.men, 0)); awake = Math.max(awake, zone.awake.size); down += d.low.size; for (const { s } of team) { for (const m of s.messages) if (m.t === 'sneak') signs++; s.messages.length = 0; } a.log.length = 0;
}
ms.sort((x, y) => x - y); const at = (q: number): string => ms[Math.min(ms.length - 1, Math.floor(ms.length * q))]!.toFixed(1);
console.log(`${on ? 'on ' : 'off'} ${people} people, ${minutes} min: a step takes ${(ms.reduce((x, y) => x + y, 0) / ms.length).toFixed(1)} ms on average, ${at(0.5)} median, ${at(0.95)} of 95, ${at(0.99)} of 99, longest ${at(1)}; awake at most ${awake}; runners at once ${runs}, parties out ${hunts} with ${men} men, alarms and runs ${d.count - was}; fell ${fell}${low === undefined ? '' : `; crouched at once on average ${(down / ms.length).toFixed(0)}, signs sent a second ${(signs / (minutes * 60)).toFixed(1)}`}`);
console.log([...part].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / ms.length).toFixed(2)}`).join(', '));
process.exit(0);
